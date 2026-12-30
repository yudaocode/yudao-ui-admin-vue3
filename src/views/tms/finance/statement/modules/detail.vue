<!-- 对账单详情与调差弹窗 -->
<script lang="ts" setup>
import type { TmsStatementRespVO } from '@/api/tms/finance/statement'

import {
  deleteStatementAdjust,
  getStatement,
  removeStatementFee
} from '@/api/tms/finance/statement'
import {
  DICT_TYPE,
  TmsFeeDirectionEnum,
  TmsPaymentStatusEnum,
  TmsStatementItemTypeEnum,
  TmsStatementStatusEnum
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getDictLabel } from '@/utils/dict'
import { formatFenToYuan } from '@/utils/number'

import StatementAdjustForm from './adjust-form.vue'

defineOptions({ name: 'TmsStatementDetail' })
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<TmsStatementRespVO>()
const adjustFormRef = ref<InstanceType<typeof StatementAdjustForm>>()
const isDraft = computed(() => detailData.value?.status === TmsStatementStatusEnum.DRAFT)
const feeItems = computed(() =>
  (detailData.value?.items || []).filter((item) => item.itemType === TmsStatementItemTypeEnum.FEE)
)
const adjustItems = computed(() =>
  (detailData.value?.items || []).filter(
    (item) => item.itemType === TmsStatementItemTypeEnum.ADJUST
  )
)

/** 加载详情 */
async function loadDetail(id: number) {
  loading.value = true
  try {
    const data = await getStatement(id)
    if (!data) {
      message.error('对账单不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  await loadDetail(id)
}

/** 明细变更后刷新，并通知父组件 */
async function handleSuccess() {
  await loadDetail(detailData.value!.id)
  emit('change')
}

/** 新增调差 */
function handleAdjustForm() {
  return adjustFormRef.value?.open()
}

/** 移除费用，费用回到待出账 */
async function handleRemoveFee(itemId: number) {
  try {
    await message.confirm('移除后费用回到待出账，是否继续？', '移除费用')
  } catch {
    return
  }
  // 发起移除
  await removeStatementFee({ id: detailData.value!.id, itemId })
  message.success('移除成功')
  // 刷新详情
  await handleSuccess()
}

/** 删除调差 */
async function handleDeleteAdjust(itemId: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteStatementAdjust({ id: detailData.value!.id, itemId })
  message.success('删除成功')
  // 刷新详情
  await handleSuccess()
}

/** 供父组件打开对账单详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="980px" title="对账单详情">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ detailData.no }}</span>
          <DictTag :type="DICT_TYPE.TMS_STATEMENT_STATUS" :value="detailData.status" />
          <DictTag :type="DICT_TYPE.TMS_SETTLEMENT_STATUS" :value="detailData.settlementStatus" />
          <DictTag
            v-if="detailData.direction === TmsFeeDirectionEnum.RECEIVABLE"
            :type="DICT_TYPE.TMS_CUSTOMER_CONFIRM_STATUS"
            :value="detailData.customerConfirmStatus"
          />
        </div>
        <ElAlert
          v-if="detailData.disputeReason"
          :closable="false"
          :title="`货主异议：${detailData.disputeReason}（${formatDateTime(detailData.disputeTime)}）`"
          class="!mb-12px"
          show-icon
          type="error"
        />
        <ElDescriptions :column="2" border>
          <ElDescriptionsItem label="往来方">{{ detailData.partyName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="账期">
            {{ `${detailData.periodStart} 至 ${detailData.periodEnd}` }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="到期日">{{ detailData.dueDate }}</ElDescriptionsItem>
          <ElDescriptionsItem label="确认人">{{ detailData.confirmUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="确认时间">
            {{ formatDateTime(detailData.confirmTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注">{{ detailData.remark }}</ElDescriptionsItem>
        </ElDescriptions>
        <div class="my-16px rounded-4px bg-[var(--el-fill-color-light)] p-16px text-16px">
          费用 {{ formatFenToYuan(detailData.feeAmount) }} ＋ 调差
          {{ formatFenToYuan(detailData.adjustAmount) }} ＝ 净额
          <b>{{ formatFenToYuan(detailData.netAmount) }}</b> 元，已核销
          {{ formatFenToYuan(detailData.paidAmount) }} 元
        </div>

        <div class="mb-8px font-bold">费用明细（{{ feeItems.length }} 笔）</div>
        <ElTable :data="feeItems" border max-height="320">
          <ElTableColumn label="订单 / 派车单" min-width="180">
            <template #default="{ row }">
              <div>{{ row.orderNo || '车次共享' }}</div>
              <div class="text-12px text-gray-500">{{ row.tripNo }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="费用类型" prop="feeType" width="110">
            <template #default="{ row }">
              <DictTag :type="DICT_TYPE.TMS_FEE_TYPE" :value="row.feeType" />
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="发生时间" prop="occurTime" width="170">
            <template #default="{ row }">
              {{ formatDateTime(row.occurTime) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="金额(元)" prop="amount" width="130">
            <template #default="{ row }">
              {{ formatFenToYuan(row.amount) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="说明" prop="remark" min-width="140" />
          <ElTableColumn v-if="isDraft" align="center" label="操作" width="80">
            <template #default="{ row }">
              <ElButton
                v-hasPermi="['tms:statement:update']"
                link
                type="danger"
                @click="handleRemoveFee(row.id)"
              >
                移除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>

        <div class="mb-8px mt-16px flex items-center justify-between">
          <span class="font-bold">差异调差（{{ adjustItems.length }} 笔）</span>
          <ElButton
            v-if="isDraft"
            v-hasPermi="['tms:statement:update']"
            plain
            type="primary"
            @click="handleAdjustForm()"
          >
            <Icon class="mr-5px" icon="ep:plus" />
            新增调差
          </ElButton>
        </div>
        <ElTable :data="adjustItems" border empty-text="没有调差">
          <ElTableColumn align="center" label="调差原因" prop="adjustReason" width="120">
            <template #default="{ row }">
              <DictTag :type="DICT_TYPE.TMS_STATEMENT_ADJUST_REASON" :value="row.adjustReason" />
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="金额(元)" prop="amount" width="130">
            <template #default="{ row }">
              {{ formatFenToYuan(row.amount) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="说明" prop="remark" min-width="200" />
          <ElTableColumn v-if="isDraft" align="center" label="操作" width="80">
            <template #default="{ row }">
              <ElButton
                v-hasPermi="['tms:statement:update']"
                link
                type="danger"
                @click="handleDeleteAdjust(row.id)"
              >
                删除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>

        <div class="mb-8px mt-16px font-bold">关联收付款</div>
        <ElTable :data="detailData.payments || []" border empty-text="没有收付款">
          <ElTableColumn label="收付款单号" min-width="180">
            <template #default="{ row }">
              <span :class="{ 'line-through': row.status === TmsPaymentStatusEnum.VOIDED }">
                {{ row.no }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="方式" width="110">
            <template #default="{ row }">
              {{ getDictLabel(DICT_TYPE.TMS_PAYMENT_METHOD, row.paymentMethod) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="收付时间" prop="paymentTime" width="170">
            <template #default="{ row }">
              {{ formatDateTime(row.paymentTime) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="本单核销(元)" prop="amount" width="130">
            <template #default="{ row }">
              {{ formatFenToYuan(row.amount) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="状态" prop="status" width="100">
            <template #default="{ row }">
              <DictTag :type="DICT_TYPE.TMS_PAYMENT_STATUS" :value="row.status" />
            </template>
          </ElTableColumn>
        </ElTable>
      </template>
    </div>
    <!-- 新增调差 -->
    <StatementAdjustForm
      ref="adjustFormRef"
      :statement-id="detailData?.id"
      @success="handleSuccess"
    />
  </Dialog>
</template>
