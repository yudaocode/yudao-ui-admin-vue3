<!-- 利润表页 -->
<script lang="ts" setup>
import type { FmsReportItemRespVO, FmsReportListReqVO } from '@/api/fms/report'
import type { FmsIncomeStatementCheckRespVO } from '@/api/fms/report/income-statement'

import {
  checkIncomeStatement,
  exportIncomeStatement,
  getIncomeStatement
} from '@/api/fms/report/income-statement'
import download from '@/utils/download'
import {
  FmsReportFormulaForm,
  FmsReportCheckAlert,
  FmsReportPeriodBar,
  FmsReportPrintButton
} from '@/views/fms/report/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { FMS_REPORT_TYPE } from '@/views/fms/utils/constants'
import { formatMoney } from '@/views/fms/utils/format'

defineOptions({ name: 'FmsIncomeStatement' })

const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const exportLoading = ref(false)
const list = ref<FmsReportItemRespVO[]>([])
const checkResult = ref<FmsIncomeStatementCheckRespVO>()
const periodLabel = ref('') // 会计期间文本，用于导出文件名
const queryParams = reactive<FmsReportListReqVO>({
  accountSetId: 0,
  startMonth: '',
  endMonth: ''
})
const formulaFormRef = ref<InstanceType<typeof FmsReportFormulaForm>>()

watch(accountSetId, () => handleRefresh())

/** 工具栏查询 */
async function handleQuery(value: { startMonth: string; endMonth: string; label: string }) {
  periodLabel.value = value.label
  Object.assign(queryParams, value, { accountSetId: accountSetId.value })
  await handleRefresh()
}

/** 刷新利润表和检查结果 */
async function handleRefresh() {
  if (!accountSetId.value || !queryParams.endMonth) {
    list.value = []
    checkResult.value = undefined
    return
  }
  loading.value = true
  try {
    queryParams.accountSetId = accountSetId.value
    list.value = await getIncomeStatement(queryParams)
    checkResult.value = await checkIncomeStatement(queryParams)
  } finally {
    loading.value = false
  }
}

/** 导出利润表 */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportIncomeStatement(queryParams)
    download.excel(data, `利润表-${periodLabel.value}.xls`)
  } finally {
    exportLoading.value = false
  }
}

/** 项目名称样式：按层级缩进，汇总项加粗 */
function itemClass(item: FmsReportItemRespVO) {
  return [{ 'pl-20px': item.level === 2, 'pl-40px': item.level === 3, 'font-600': !item.editable }]
}

/** 打开公式编辑弹窗 */
function openFormula(item: FmsReportItemRespVO) {
  formulaFormRef.value?.open(item, 'income')
}
</script>

<template>
  <doc-alert title="【报表】财务报表" url="https://doc.iocoder.cn/fms/report/" />
  <!-- 工具栏 -->
  <ContentWrap>
    <FmsReportPeriodBar @query="handleQuery">
      <FmsReportPrintButton
        v-hasPermi="['fms:report:income-statement:print']"
        :disabled="!queryParams.endMonth"
        :period-label="periodLabel"
        target="fms-income-statement-table"
        title="利润表"
      />
      <el-button
        v-hasPermi="['fms:report:income-statement:export']"
        :disabled="!queryParams.endMonth"
        :loading="exportLoading"
        type="success"
        plain
        @click="handleExport"
      >
        <Icon icon="ep:download" class="mr-5px" />
        导出
      </el-button>
    </FmsReportPeriodBar>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <FmsReportCheckAlert :result="checkResult" :report-type="FMS_REPORT_TYPE.INCOME_STATEMENT" />
    <el-table
      id="fms-income-statement-table"
      v-loading="loading"
      :data="list"
      border
      height="calc(100vh - 220px)"
    >
      <el-table-column label="项目" min-width="420">
        <template #default="scope">
          <div class="flex items-center gap-4px">
            <span :class="itemClass(scope.row)">{{ scope.row.name }}</span>
            <el-button
              v-if="scope.row.editable && fmsStore.isAccountSetWritable"
              v-hasPermi="['fms:report:income-statement:update']"
              link
              type="primary"
              title="编辑公式"
              @click="openFormula(scope.row)"
            >
              <Icon icon="ep:edit-pen" />
            </el-button>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="行次" width="90" prop="rowNo" align="center" />
      <el-table-column label="本年累计金额" min-width="180" align="right">
        <template #default="scope">{{ formatMoney(scope.row.yearAmount) }}</template>
      </el-table-column>
      <el-table-column label="本期金额" min-width="180" align="right">
        <template #default="scope">{{ formatMoney(scope.row.currentAmount) }}</template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <!-- 公式编辑弹窗 -->
  <FmsReportFormulaForm ref="formulaFormRef" @success="handleRefresh" />
</template>
