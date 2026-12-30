<!-- 货主端运费对账明细、确认和异议弹窗 -->
<script lang="ts" setup>
import type {
  ShipperPortalStatementItemRespVO,
  ShipperPortalStatementRespVO
} from '@/api/tms/portal/shipper/statement'

import {
  confirmStatement,
  disputeStatement,
  exportStatement,
  getStatement,
  getStatementItemPage
} from '@/api/tms/portal/shipper/statement'
import { DICT_TYPE, TmsCustomerConfirmStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import download from '@/utils/download'
import { formatCount, formatFenToYuan } from '@/utils/number'

const DISPUTE_MIN_LENGTH = 10
const DISPUTE_MAX_LENGTH = 500

defineOptions({ name: 'TmsShipperPortalStatementDetail' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const submitLoading = ref(false)
const exportLoading = ref(false)
const detailData = ref<ShipperPortalStatementRespVO>()
const list = ref<ShipperPortalStatementItemRespVO[]>([])
const total = ref(0)
const queryParams = reactive({ pageNo: 1, pageSize: 10, statementId: 0 })
const isPending = computed(
  () => detailData.value?.portalStatus === TmsCustomerConfirmStatusEnum.PENDING
)

/** 刷新明细 */
async function handleRefresh() {
  const data = await getStatementItemPage(queryParams)
  list.value = data.list
  total.value = data.total
}

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  list.value = []
  queryParams.pageNo = 1
  queryParams.statementId = id
  loading.value = true
  try {
    const [data] = await Promise.all([getStatement(id), handleRefresh()])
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

/** 提交后刷新详情，并通知父组件 */
async function handleSuccess() {
  await open(detailData.value!.id)
  // 发送操作成功的事件
  emit('success')
}

/** 确认对账单 */
async function handleConfirm() {
  const { id, freightTotal } = detailData.value!
  try {
    await message.confirm(`确认运费总额 ${formatFenToYuan(freightTotal)} 元无误？确认后不能撤回。`)
  } catch {
    return
  }
  // 发起确认
  submitLoading.value = true
  try {
    await confirmStatement({ id, netAmount: freightTotal })
    message.success('确认成功')
    await handleSuccess()
  } finally {
    submitLoading.value = false
  }
}

/** 提出异议 */
async function handleDispute() {
  const { id, freightTotal } = detailData.value!
  let reason = ''
  try {
    const { value } = await message.prompt(
      `请说明有异议的订单和金额（${DISPUTE_MIN_LENGTH}~${DISPUTE_MAX_LENGTH} 字）`,
      '提出异议'
    )
    reason = value || ''
  } catch {
    return
  }
  // 全空白按未填写处理
  if (!reason.trim() || reason.length < DISPUTE_MIN_LENGTH || reason.length > DISPUTE_MAX_LENGTH) {
    message.warning(`异议说明需要 ${DISPUTE_MIN_LENGTH}~${DISPUTE_MAX_LENGTH} 字`)
    return
  }
  // 发起异议
  submitLoading.value = true
  try {
    await disputeStatement({ id, netAmount: freightTotal, reason })
    message.success('已提交，请等待对方处理')
    await handleSuccess()
  } finally {
    submitLoading.value = false
  }
}

/** 导出明细 */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportStatement(queryParams.statementId)
    download.excel(data, `运费对账单-${detailData.value!.statementNo}.xls`)
  } finally {
    exportLoading.value = false
  }
}

/** 供父组件打开运费对账明细弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="1000px" title="运费对账明细">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ detailData.statementNo }}</span>
          <DictTag :type="DICT_TYPE.TMS_CUSTOMER_CONFIRM_STATUS" :value="detailData.portalStatus" />
        </div>
        <ElAlert
          v-if="detailData.disputeReason"
          :closable="false"
          :title="`异议说明：${detailData.disputeReason}（${formatDateTime(detailData.disputeTime)}）`"
          class="!mb-12px"
          show-icon
          type="warning"
        />
        <ElDescriptions :column="2" border class="mb-16px">
          <ElDescriptionsItem label="货主">{{ detailData.customerName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="账期">
            {{ `${detailData.periodStart} 至 ${detailData.periodEnd}` }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="运费总额(元)">
            {{ formatFenToYuan(detailData.freightTotal) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="其中优惠调差(元)">
            {{ formatFenToYuan(detailData.adjustTotal) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="已付(元)">
            {{ formatFenToYuan(detailData.paidTotal) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="待付(元)">
            {{ formatFenToYuan(detailData.freightTotal - detailData.paidTotal) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :span="2" label="确认时间">
            {{ formatDateTime(detailData.confirmTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <ElTable :data="list" border>
          <ElTableColumn label="订单号 / 委托单号" min-width="180">
            <template #default="{ row }">
              <div>{{ row.orderNo }}</div>
              <div class="text-12px text-gray-500">{{ row.customerOrderNo }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn label="起止城市" min-width="160">
            <template #default="{ row }">
              <template v-if="row.orderNo">
                {{ row.originCity }} → {{ row.destinationCity }}
              </template>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="签收时间" prop="signTime" width="170">
            <template #default="{ row }">
              {{ formatDateTime(row.signTime) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="计费重量(吨)" prop="billingWeight" width="110">
            <template #default="{ row }">
              {{ formatCount(row.billingWeight) }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="费用项目" prop="feeItemName" width="110" />
          <ElTableColumn align="right" label="金额(元)" prop="freightAmount" width="120">
            <template #default="{ row }">
              {{ formatFenToYuan(row.freightAmount) }}
            </template>
          </ElTableColumn>
        </ElTable>
        <!-- 分页 -->
        <Pagination
          v-model:limit="queryParams.pageSize"
          v-model:page="queryParams.pageNo"
          :total="total"
          @pagination="handleRefresh"
        />
      </template>
    </div>
    <template #footer>
      <ElButton
        v-hasPermi="['tms:portal-shipper-statement:export']"
        :loading="exportLoading"
        @click="handleExport"
      >
        导出明细
      </ElButton>
      <template v-if="isPending">
        <ElButton
          v-hasPermi="['tms:portal-shipper-statement:dispute']"
          :loading="submitLoading"
          type="warning"
          @click="handleDispute"
        >
          提出异议
        </ElButton>
        <ElButton
          v-hasPermi="['tms:portal-shipper-statement:confirm']"
          :loading="submitLoading"
          type="primary"
          @click="handleConfirm"
        >
          确认无误
        </ElButton>
      </template>
    </template>
  </Dialog>
</template>
