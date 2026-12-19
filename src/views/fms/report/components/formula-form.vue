<script lang="ts" setup>
import type { TableColumnCtx } from 'element-plus'

import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type { FmsReportFormulaUpdateReqVO, FmsReportItemRespVO } from '@/api/fms/report'
import type { FmsCashFlowAdjustmentRespVO } from '@/api/fms/report/cash-flow-statement'

import { getSimpleSubjectList } from '@/api/fms/config/subject'
import { updateBalanceSheetFormula } from '@/api/fms/report/balance-sheet'
import { updateCashFlowAdjustmentFormula } from '@/api/fms/report/cash-flow-statement'
import { updateIncomeStatementFormula } from '@/api/fms/report/income-statement'
import { DICT_TYPE, FMS_FORMULA_RULE, FMS_SUBJECT_STATUS } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { treeToList } from '@/utils/tree'
import { FmsSubjectSelect } from '@/views/fms/config/subject/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { formatFmsAmount } from '@/views/fms/utils'

defineOptions({ name: 'FmsReportFormulaForm' })
const emit = defineEmits<{ success: [] }>()

/** 公式编辑适用的报表类型 */
type FormulaType = 'balance' | 'income' | 'cash-flow'

/** 公式编辑表单的公式项 */
interface FormulaFormData {
  subjectId?: number // 科目编号
  subjectName: string // 科目名称
  subjectNumber: string // 科目编码
  operator: '+' | '-' // 运算符
  rules: number // 取数规则
  openingAmount?: number // 期初金额
  closingAmount?: number // 期末金额
  currentAmount?: number // 本期金额
  yearAmount?: number // 本年累计金额
}

interface SummaryMethodProps {
  columns: TableColumnCtx<FormulaFormData>[]
  data: FormulaFormData[]
}

const message = useMessage()
const fmsStore = useFmsStore()

const dialogVisible = ref(false)
const loading = ref(false)
const formulaType = ref<FormulaType>('balance') // 当前报表类型
const currentItem = ref<FmsReportItemRespVO | FmsCashFlowAdjustmentRespVO>() // 当前编辑的报表项目
const subjects = ref<FmsSubjectRespVO[]>([]) // 账套下的平铺科目列表
const formulaList = ref<FormulaFormData[]>([]) // 编辑中的公式项列表
const subjectId = ref<number>() // 待添加的科目编号
const rules = ref<number>(FMS_FORMULA_RULE.BALANCE) // 待添加的取数规则
const operator = ref<'+' | '-'>('+') // 待添加的运算符
const balanceFormulaRuleOptions = getIntDictOptions(DICT_TYPE.FMS_FORMULA_RULE).filter((item) =>
  [FMS_FORMULA_RULE.BALANCE, FMS_FORMULA_RULE.DEBIT_BALANCE, FMS_FORMULA_RULE.CREDIT_BALANCE].some(
    (rule) => rule === item.value
  )
)
const incomeFormulaRuleOptions = getIntDictOptions(DICT_TYPE.FMS_FORMULA_RULE).filter((item) =>
  [
    FMS_FORMULA_RULE.DEBIT_AMOUNT,
    FMS_FORMULA_RULE.CREDIT_AMOUNT,
    FMS_FORMULA_RULE.PROFIT_LOSS_AMOUNT
  ].some((rule) => rule === item.value)
)

const enabledSubjects = computed(() =>
  subjects.value.filter((subject) => subject.status === FMS_SUBJECT_STATUS.ENABLED)
)
const ruleOptions = computed(() =>
  formulaType.value === 'balance' ? balanceFormulaRuleOptions : incomeFormulaRuleOptions
) // 取数规则选项：资产负债表使用余额类规则，其他报表使用发生额类规则

/** 打开弹窗 */
async function open(item: FmsReportItemRespVO | FmsCashFlowAdjustmentRespVO, type: FormulaType) {
  const accountSetId = fmsStore.getAccountSetId
  if (!accountSetId) {
    return
  }
  dialogVisible.value = true
  loading.value = true
  formulaType.value = type
  currentItem.value = item
  subjectId.value = undefined
  operator.value = '+'
  rules.value = type === 'balance' ? FMS_FORMULA_RULE.BALANCE : FMS_FORMULA_RULE.DEBIT_AMOUNT
  formulaList.value = parseFormula(item.formula)
  try {
    subjects.value = treeToList(await getSimpleSubjectList({ accountSetId }))
  } finally {
    loading.value = false
  }
}

/** 添加公式项 */
function handleAdd() {
  const subject = subjects.value.find((item) => item.id === subjectId.value)
  if (!subject) {
    message.warning('请选择科目')
    return
  }
  if (formulaList.value.some((item) => item.subjectId === subject.id)) {
    message.warning('科目不能重复添加')
    return
  }
  formulaList.value.unshift({
    subjectId: subject.id,
    subjectName: subject.name,
    subjectNumber: subject.code,
    operator: operator.value,
    rules: rules.value,
    openingAmount: 0,
    closingAmount: 0,
    currentAmount: 0,
    yearAmount: 0
  })
  subjectId.value = undefined
}

/** 移除公式项 */
function handleRemove(index: number) {
  formulaList.value.splice(index, 1)
}

/** 提交保存 */
async function submitForm() {
  const accountSetId = fmsStore.getAccountSetId
  if (!accountSetId || !currentItem.value) {
    return
  }
  if (formulaList.value.some((item) => !item.subjectId)) {
    message.warning('公式中存在已失效科目，请删除后保存')
    return
  }
  loading.value = true
  try {
    const data: FmsReportFormulaUpdateReqVO = {
      accountSetId,
      id: currentItem.value.id,
      formulas: formulaList.value.map((item) => ({
        subjectId: item.subjectId as number,
        operator: item.operator,
        rules: item.rules
      }))
    }
    if (formulaType.value === 'balance') {
      await updateBalanceSheetFormula(data)
    } else if (formulaType.value === 'income') {
      await updateIncomeStatementFormula(data)
    } else {
      await updateCashFlowAdjustmentFormula(data)
    }
    message.success('保存成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    loading.value = false
  }
}

/** 解析报表项目的公式 JSON，无法解析时返回空列表 */
function parseFormula(formula?: string): FormulaFormData[] {
  if (!formula) {
    return []
  }
  try {
    const values: unknown = JSON.parse(formula)
    if (!Array.isArray(values)) {
      return []
    }
    return values.filter(
      (item): item is FormulaFormData =>
        typeof item === 'object' && item !== null && 'subjectNumber' in item
    )
  } catch {
    return []
  }
}

/** 获得取数规则名称 */
function getRuleName(value: number) {
  return ruleOptions.value.find((item) => item.value === value)?.label
}

/** 表格合计行 */
function getSummaries({ columns, data }: SummaryMethodProps) {
  // 金额列固定在取数规则列之后：资产负债表为期末/年初数，其他报表为本期/本年累计金额
  const amountFields: (keyof FormulaFormData)[] =
    formulaType.value === 'balance'
      ? ['closingAmount', 'openingAmount']
      : ['currentAmount', 'yearAmount']
  return columns.map((_, index) => {
    if (index === 0) {
      return '合计'
    }
    const field = amountFields[index - 3]
    if (!field) {
      return ''
    }
    const total = data.reduce((result, item) => {
      const amount = Number(item[field] || 0)
      return result + (item.operator === '-' ? -amount : amount)
    }, 0)
    return formatFmsAmount(total)
  })
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`编辑公式——${currentItem?.name || ''}`" width="900px">
    <div v-loading="loading">
      <!-- 公式项编辑 -->
      <el-form class="-mb-15px" :inline="true">
        <el-form-item label="科目">
          <FmsSubjectSelect v-model="subjectId" :options="enabledSubjects" class="!w-240px" />
        </el-form-item>
        <el-form-item label="取数规则">
          <el-select v-model="rules" class="!w-120px">
            <el-option
              v-for="option in ruleOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="运算符号">
          <el-radio-group v-model="operator">
            <el-radio value="+">+</el-radio>
            <el-radio value="-">-</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleAdd">添加</el-button>
        </el-form-item>
      </el-form>

      <!-- 公式项列表 -->
      <el-table
        :data="formulaList"
        border
        class="mt-8px"
        max-height="320"
        show-summary
        :summary-method="getSummaries"
      >
        <el-table-column label="科目" min-width="240">
          <template #default="scope">
            {{ scope.row.subjectNumber }} {{ scope.row.subjectName }}
            <el-tag v-if="!scope.row.subjectId" class="ml-6px" size="small" type="danger">
              科目已失效
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="运算符号" prop="operator" width="90" align="center" />
        <el-table-column label="取数规则" width="150">
          <template #default="scope">{{ getRuleName(scope.row.rules) }}</template>
        </el-table-column>
        <el-table-column v-if="formulaType === 'balance'" label="期末数" align="right">
          <template #default="scope">{{ formatFmsAmount(scope.row.closingAmount) }}</template>
        </el-table-column>
        <el-table-column v-if="formulaType === 'balance'" label="年初数" align="right">
          <template #default="scope">{{ formatFmsAmount(scope.row.openingAmount) }}</template>
        </el-table-column>
        <el-table-column v-if="formulaType !== 'balance'" label="本期金额" align="right">
          <template #default="scope">{{ formatFmsAmount(scope.row.currentAmount) }}</template>
        </el-table-column>
        <el-table-column v-if="formulaType !== 'balance'" label="本年累计金额" align="right">
          <template #default="scope">{{ formatFmsAmount(scope.row.yearAmount) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center">
          <template #default="scope">
            <el-button link type="danger" @click="handleRemove(scope.$index)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-alert
        class="!mt-16px"
        :title="
          formulaType === 'balance'
            ? '新公式将应用于当前报表和以后尚未生成的报表，不影响其他已生成的历史报表'
            : '新公式仅应用于当前报表，不影响其他期间报表'
        "
        type="warning"
        show-icon
        :closable="false"
      />
    </div>
    <template #footer>
      <el-button :disabled="loading" type="primary" @click="submitForm">保 存</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
