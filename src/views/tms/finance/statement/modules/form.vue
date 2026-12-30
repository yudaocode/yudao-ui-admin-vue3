<!-- 选费出账弹窗：新建对账单，或向草稿追加费用 -->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type {
  TmsStatementCandidateFeeRespVO,
  TmsStatementCandidatePartyRespVO,
  TmsStatementCreateReqVO,
  TmsStatementRespVO
} from '@/api/tms/finance/statement'

import { ElMessageBox } from 'element-plus'

import {
  addStatementFees,
  createStatement,
  getCandidateFeeList,
  getCandidatePartyList
} from '@/api/tms/finance/statement'
import { DICT_TYPE, TmsFeeDirectionEnum, TmsPartyTypeEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { formatFenToYuan } from '@/utils/number'

defineOptions({ name: 'TmsStatementForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => (statement.value ? `追加费用 - ${statement.value.no}` : '选费出账'))
const partyLoading = ref(false)
const feeLoading = ref(false)
const formLoading = ref(false)
const statement = ref<TmsStatementRespVO>() // 追加费用的草稿
const parties = ref<TmsStatementCandidatePartyRespVO[]>([])
const party = ref<TmsStatementCandidatePartyRespVO>()
const fees = ref<TmsStatementCandidateFeeRespVO[]>([])
const selectedList = ref<TmsStatementCandidateFeeRespVO[]>([])
const feeTableRef = ref<TableInstance>()
const defaultData: Partial<TmsStatementCreateReqVO> = {
  partyType: TmsPartyTypeEnum.CUSTOMER,
  periodStart: '',
  periodEnd: '',
  dueDate: undefined
}
const formData = ref<Partial<TmsStatementCreateReqVO>>({ ...defaultData })
const direction = computed(() =>
  formData.value.partyType === TmsPartyTypeEnum.CUSTOMER
    ? TmsFeeDirectionEnum.RECEIVABLE
    : TmsFeeDirectionEnum.PAYABLE
)
const positiveAmount = computed(() =>
  selectedList.value.reduce((sum, fee) => sum + Math.max(fee.amount, 0), 0)
)
const deductAmount = computed(() =>
  selectedList.value.reduce((sum, fee) => sum + Math.min(fee.amount, 0), 0)
)

/** 加载待出账的往来方 */
async function loadParties() {
  party.value = undefined
  fees.value = []
  if (!formData.value.periodEnd) {
    parties.value = []
    return
  }
  partyLoading.value = true
  try {
    parties.value = await getCandidatePartyList({
      direction: direction.value,
      partyType: formData.value.partyType!,
      periodEnd: formData.value.periodEnd
    })
  } finally {
    partyLoading.value = false
  }
}

/** 加载往来方的待出账费用，默认勾选全部可入账费用 */
async function loadFees(partyId: number) {
  fees.value = []
  feeLoading.value = true
  try {
    fees.value = await getCandidateFeeList({
      direction: direction.value,
      partyType: formData.value.partyType!,
      partyId,
      periodEnd: formData.value.periodEnd!
    })
    await nextTick()
    fees.value
      .filter((fee) => fee.selectable)
      .forEach((fee) => feeTableRef.value?.toggleRowSelection(fee, true))
  } finally {
    feeLoading.value = false
  }
}

/** 选择往来方 */
async function handlePartyChange(row: TmsStatementCandidatePartyRespVO | null) {
  if (!row) {
    return
  }
  party.value = row
  await loadFees(row.partyId)
}

/** 截止日期变化后重新加载 */
async function handlePeriodChange() {
  if (statement.value) {
    await loadFees(statement.value.partyId)
    return
  }
  await loadParties()
}

/** 打开弹窗，传入草稿时为追加费用 */
async function open(partyType: number, draft?: TmsStatementRespVO) {
  resetForm()
  dialogVisible.value = true
  statement.value = draft
  const today = formatDate(new Date(), 'YYYY-MM-DD')
  formData.value.partyType = partyType
  formData.value.periodStart = draft?.periodStart || `${today.slice(0, 8)}01`
  formData.value.periodEnd = draft && draft.periodEnd > today ? draft.periodEnd : today
  await handlePeriodChange()
}

/** 选择追加到已有草稿，还是新建对账单 */
async function selectDraft() {
  if (!party.value?.draftStatementId) {
    return undefined
  }
  await ElMessageBox.confirm(
    `「${party.value.partyName}」已有草稿 ${party.value.draftStatementNo}，请选择处理方式`,
    '已有草稿',
    {
      cancelButtonText: '新建对账单',
      confirmButtonText: '追加到草稿',
      distinguishCancelAndClose: true,
      type: 'warning'
    }
  )
  return party.value.draftStatementId
}

/** 生成对账单 */
async function submitForm() {
  // 校验选择
  const feeIds = selectedList.value.map((fee) => fee.id)
  if (feeIds.length === 0) {
    message.warning('请勾选需要入账的费用')
    return
  }
  let statementId = statement.value?.id
  if (!statementId) {
    try {
      statementId = await selectDraft()
    } catch (action) {
      // 情况一：关闭弹窗，中止提交；情况二：选择新建，继续提交
      if (action !== 'cancel') {
        return
      }
    }
  }
  formLoading.value = true
  try {
    // 提交请求
    if (statementId) {
      await addStatementFees({ id: statementId, feeIds, periodEnd: formData.value.periodEnd })
      message.success('追加成功')
    } else {
      await createStatement({
        ...formData.value,
        direction: direction.value,
        partyId: party.value!.partyId,
        feeIds
      } as TmsStatementCreateReqVO)
      message.success('已生成对账单草稿')
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  statement.value = undefined
  parties.value = []
  party.value = undefined
  fees.value = []
  selectedList.value = []
  formData.value = { ...defaultData }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="1200px">
    <ElForm :inline="true" label-width="80px">
      <ElFormItem v-if="!statement" label="往来方">
        <ElRadioGroup v-model="formData.partyType" @change="loadParties">
          <ElRadioButton
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_PARTY_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-if="!statement" label="账期开始">
        <ElDatePicker
          v-model="formData.periodStart"
          :clearable="false"
          class="!w-150px"
          type="date"
          value-format="YYYY-MM-DD"
        />
      </ElFormItem>
      <ElFormItem label="账期截止">
        <ElDatePicker
          v-model="formData.periodEnd"
          :clearable="false"
          class="!w-150px"
          type="date"
          value-format="YYYY-MM-DD"
          @change="handlePeriodChange"
        />
      </ElFormItem>
      <ElFormItem v-if="!statement" label="到期日">
        <ElDatePicker
          v-model="formData.dueDate"
          class="!w-150px"
          placeholder="默认按账期推算"
          type="date"
          value-format="YYYY-MM-DD"
        />
      </ElFormItem>
    </ElForm>
    <div class="flex gap-16px">
      <ElTable
        v-if="!statement"
        v-loading="partyLoading"
        :data="parties"
        border
        class="!w-340px shrink-0"
        empty-text="没有待出账的往来方"
        height="420"
        highlight-current-row
        row-key="partyId"
        @current-change="handlePartyChange"
      >
        <ElTableColumn label="往来方" min-width="150">
          <template #default="{ row }">
            <div>{{ row.partyName }}</div>
            <div v-if="row.draftStatementNo" class="text-12px text-[var(--el-color-warning)]">
              草稿 {{ row.draftStatementNo }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="待出账(元)" width="130">
          <template #default="{ row }">
            <div>{{ formatFenToYuan(row.feeAmount) }}</div>
            <div class="text-12px text-gray-500">{{ row.feeCount }} 笔</div>
          </template>
        </ElTableColumn>
      </ElTable>
      <ElTable
        ref="feeTableRef"
        v-loading="feeLoading"
        :data="fees"
        :empty-text="party || statement ? '没有待出账费用' : '请先选择左侧往来方'"
        border
        class="min-w-0 flex-1"
        height="420"
        row-key="id"
        @selection-change="(rows: TmsStatementCandidateFeeRespVO[]) => (selectedList = rows)"
      >
        <ElTableColumn :selectable="(row) => row.selectable" type="selection" width="45" />
        <ElTableColumn label="订单 / 派车单" min-width="170">
          <template #default="{ row }">
            <div>{{ row.orderNo || '车次共享' }}</div>
            <div class="text-12px text-gray-500">{{ row.tripNo }}</div>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="费用类型" prop="feeType" width="100">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.TMS_FEE_TYPE" :value="row.feeType" />
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="金额(元)" prop="amount" width="120">
          <template #default="{ row }">
            {{ formatFenToYuan(row.amount) }}
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="发生时间" width="165">
          <template #default="{ row }">{{ formatDateTime(row.occurTime) }}</template>
        </ElTableColumn>
        <ElTableColumn label="入账条件" min-width="150">
          <template #default="{ row }">
            <ElTag v-if="row.selectable" type="success">可入账</ElTag>
            <span v-else class="text-[var(--el-color-warning)]">{{ row.blockReason }}</span>
          </template>
        </ElTableColumn>
      </ElTable>
    </div>
    <template #footer>
      <div class="flex items-center justify-between">
        <span>
          已选 {{ selectedList.length }} 笔，正向 {{ formatFenToYuan(positiveAmount) }}，扣款
          {{ formatFenToYuan(deductAmount) }}，净额
          <b>{{ formatFenToYuan(positiveAmount + deductAmount) }}</b> 元
        </span>
        <div>
          <ElButton :loading="formLoading" type="primary" @click="submitForm">
            {{ statement ? '追加费用' : '生成对账单' }}
          </ElButton>
          <ElButton @click="dialogVisible = false">取 消</ElButton>
        </div>
      </div>
    </template>
  </Dialog>
</template>
