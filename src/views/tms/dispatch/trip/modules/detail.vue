<!-- 派车单详情弹窗：基本信息、经停站、配载订单、操作日志 -->
<script lang="ts" setup>
import type { TmsTripRespVO, TmsTripStopRespVO } from '@/api/tms/dispatch/trip'
import type { OperateLogRespVO } from '@/api/system/operate-log'

import { FilePreviewDialog } from '@/components/file-preview'
import { getOperateLogPage } from '@/api/system/operate-log'
import { getTrip } from '@/api/tms/dispatch/trip'
import { DICT_TYPE, TmsTripStatusEnum, TmsTripStopStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getFileNameFromUrl, isPdf } from '@/utils/file'
import { formatCount, formatFenToYuan } from '@/utils/number'
import { checkPermi } from '@/utils/permission'
import { formatMeasure, getImageUrls } from '@/views/tms/utils'

import StopOperateForm from './stop-operate-form.vue'

defineOptions({ name: 'TmsTripDetail' })
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref('basic')
const detailData = ref<TmsTripRespVO>()
const logLoading = ref(false)
const logList = ref<OperateLogRespVO[]>([])
const logTotal = ref(0)
const logQueryParams = reactive({
  pageNo: 1,
  pageSize: 10
})
const stopFormRef = ref<InstanceType<typeof StopOperateForm>>()
const filePreviewRef = ref<InstanceType<typeof FilePreviewDialog>>()
const costVisible = computed(() => checkPermi(['tms:trip:query-cost']))
const logVisible = computed(() => checkPermi(['system:operate-log:query']))

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  activeTab.value = 'basic'
  detailData.value = undefined
  logList.value = []
  logTotal.value = 0
  logQueryParams.pageNo = 1
  await loadDetail(id)
}

/** 加载操作日志分页 */
async function loadLogs(bizId = detailData.value?.id) {
  if (!logVisible.value || !bizId) {
    return
  }
  logLoading.value = true
  try {
    const logs = await getOperateLogPage({
      pageNo: logQueryParams.pageNo,
      pageSize: logQueryParams.pageSize,
      // TODO @AI：是不是一般 type 不使用中文噢？agents md 看看怎么弄下规范呢。
      type: 'TMS 派车单',
      bizId
    })
    logList.value = logs.list
    logTotal.value = logs.total
  } finally {
    logLoading.value = false
  }
}

/** 加载详情 */
async function loadDetail(id: number) {
  loading.value = true
  try {
    const data = await getTrip(id)
    if (!data) {
      message.error('派车单不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
    await loadLogs(id)
  } finally {
    loading.value = false
  }
}

/** 打卡成功后刷新，并通知父组件 */
async function handleSuccess() {
  await loadDetail(detailData.value!.id)
  emit('change')
}

/** 经停站打卡 */
function handleStop(stop: TmsTripStopRespVO) {
  return stopFormRef.value?.open(detailData.value!, stop)
}

/** 本站关联的订单说明 */
function formatStopOrders(stop: TmsTripStopRespVO) {
  return (detailData.value?.orders || [])
    .filter((order) => stop.orderIds.includes(order.orderId))
    .map((order) => `${order.orderNo}（${formatMeasure(order.loadedMeasure, order.measureType)}）`)
    .join('、')
}

/** 站点的时间轴颜色 */
function getStopType(stop: TmsTripStopRespVO) {
  if (stop.status === TmsTripStopStatusEnum.FINISHED) {
    return 'success'
  }
  return stop.status === TmsTripStopStatusEnum.ARRIVED ? 'warning' : 'info'
}

/** 预览 PDF 文件 */
function handlePreview(url: string) {
  filePreviewRef.value?.open({ url, fileName: getFileNameFromUrl(url), downloadable: true })
}

/** 供父组件打开派车单详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="1000px" title="派车单详情">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ detailData.no }}</span>
          <DictTag :type="DICT_TYPE.TMS_TRIP_STATUS" :value="detailData.status" />
          <span class="text-gray-500">
            {{ detailData.vehicleNo }} · {{ detailData.driverName }} ·
            {{ detailData.carrierName || '自营' }}
          </span>
        </div>
        <ElTabs v-model="activeTab">
          <ElTabPane label="基本信息" name="basic">
            <ElDescriptions :column="2" border>
              <ElDescriptionsItem label="承运商">
                {{ detailData.carrierName || '自营' }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="主车">{{ detailData.vehicleNo }}</ElDescriptionsItem>
              <ElDescriptionsItem label="挂车">{{ detailData.trailerNo }}</ElDescriptionsItem>
              <ElDescriptionsItem label="司机">
                {{ `${detailData.driverName} ${detailData.driverMobile || ''}` }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="计划发车">
                {{ formatDateTime(detailData.planDepartTime) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="实际发车">
                {{ formatDateTime(detailData.departTime) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="完成时间">
                {{ formatDateTime(detailData.finishTime) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="路线">{{ detailData.routeSummary }}</ElDescriptionsItem>
              <ElDescriptionsItem label="装载">
                {{ `${formatCount(detailData.totalWeight)} 吨 · ${detailData.orderCount} 票` }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="站点进度">
                {{ `${detailData.finishedStopCount} / ${detailData.stopCount}` }}
              </ElDescriptionsItem>
              <ElDescriptionsItem v-if="costVisible" label="共享应付(元)">
                {{ formatFenToYuan(detailData.sharedCost) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="创建时间">
                {{ formatDateTime(detailData.createTime) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="备注">{{ detailData.remark }}</ElDescriptionsItem>
              <ElDescriptionsItem v-if="detailData.cancelReason" :span="2" label="作废原因">
                {{ detailData.cancelReason }}（{{ formatDateTime(detailData.cancelTime) }}）
              </ElDescriptionsItem>
            </ElDescriptions>
          </ElTabPane>
          <ElTabPane
            :label="`经停站（${detailData.finishedStopCount}/${detailData.stopCount}）`"
            name="stop"
          >
            <ElTimeline class="mt-12px">
              <ElTimelineItem
                v-for="stop in detailData.stops"
                :key="stop.id"
                :timestamp="`计划到达：${formatDateTime(stop.planArriveTime)}`"
                :type="getStopType(stop)"
                placement="top"
              >
                <div class="flex items-center gap-8px">
                  <span class="font-bold">第 {{ stop.sort }} 站</span>
                  <DictTag :type="DICT_TYPE.TMS_TRIP_STOP_TYPE" :value="stop.type" />
                  <DictTag :type="DICT_TYPE.TMS_TRIP_STOP_STATUS" :value="stop.status" />
                  <span>{{ stop.areaName }} {{ stop.address }}</span>
                  <ElButton
                    v-if="
                      detailData.status === TmsTripStatusEnum.RUNNING &&
                      stop.status !== TmsTripStopStatusEnum.FINISHED
                    "
                    v-hasPermi="['tms:trip:operate-stop']"
                    plain
                    size="small"
                    type="primary"
                    @click="handleStop(stop)"
                  >
                    {{ stop.status === TmsTripStopStatusEnum.PENDING ? '登记到站' : '登记完成' }}
                  </ElButton>
                </div>
                <div class="mt-4px text-12px text-gray-500">
                  {{ stop.contactName }} {{ stop.contactMobile }} ·
                  <span>订单：{{ formatStopOrders(stop) }}</span>
                </div>
                <div v-if="stop.arriveTime" class="mt-4px">
                  到达：{{ formatDateTime(stop.arriveTime) }}
                </div>
                <div v-if="stop.finishTime" class="mt-4px">
                  完成：{{ formatDateTime(stop.finishTime) }}
                </div>
                <div
                  v-if="stop.voucherUrls?.length"
                  class="mt-4px flex flex-wrap items-center gap-8px"
                >
                  <ElImage
                    v-for="(url, index) in getImageUrls(stop.voucherUrls)"
                    :key="url"
                    :initial-index="index"
                    :preview-src-list="getImageUrls(stop.voucherUrls)"
                    :src="url"
                    class="h-60px w-60px"
                    fit="cover"
                    preview-teleported
                  />
                  <ElLink
                    v-for="url in stop.voucherUrls.filter((item) => isPdf(item))"
                    :key="url"
                    type="primary"
                    @click="handlePreview(url)"
                  >
                    {{ getFileNameFromUrl(url) }}
                  </ElLink>
                </div>
              </ElTimelineItem>
            </ElTimeline>
          </ElTabPane>
          <ElTabPane :label="`配载订单（${detailData.orderCount}）`" name="order">
            <ElTable :data="detailData.orders" border>
              <ElTableColumn align="center" label="订单号" prop="orderNo" min-width="170" />
              <ElTableColumn align="center" label="货主" prop="customerName" min-width="140" />
              <ElTableColumn align="right" label="实装" width="120">
                <template #default="{ row }">
                  {{ formatMeasure(row.loadedMeasure, row.measureType) }}
                </template>
              </ElTableColumn>
              <ElTableColumn align="right" label="实卸" width="120">
                <template #default="{ row }">
                  {{ formatMeasure(row.unloadedMeasure, row.measureType) }}
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="吨 / 方 / 件" width="190">
                <template #default="{ row }">
                  {{ formatCount(row.loadedWeight) }} / {{ formatCount(row.loadedVolume) }} /
                  {{ row.loadedCount || 0 }}
                </template>
              </ElTableColumn>
              <ElTableColumn v-if="costVisible" align="right" label="分摊成本(元)" width="130">
                <template #default="{ row }">{{ formatFenToYuan(row.allocatedCost) }}</template>
              </ElTableColumn>
              <ElTableColumn align="center" label="回单" width="100">
                <template #default="{ row }">
                  <DictTag :type="DICT_TYPE.TMS_RECEIPT_STATUS" :value="row.receiptStatus" />
                </template>
              </ElTableColumn>
            </ElTable>
          </ElTabPane>
          <ElTabPane v-if="logVisible" :label="`操作日志（${logTotal}）`" name="log">
            <ElTable v-loading="logLoading" :data="logList" border>
              <ElTableColumn align="center" label="操作时间" prop="createTime" width="170">
                <template #default="{ row }">
                  {{ formatDateTime(row.createTime) }}
                </template>
              </ElTableColumn>
              <ElTableColumn align="center" label="操作人" prop="userName" width="110" />
              <ElTableColumn align="center" label="操作" prop="subType" width="120" />
              <ElTableColumn label="内容" min-width="300" prop="action" />
            </ElTable>
            <Pagination
              v-model:limit="logQueryParams.pageSize"
              v-model:page="logQueryParams.pageNo"
              :total="logTotal"
              @pagination="loadLogs()"
            />
          </ElTabPane>
        </ElTabs>
      </template>
    </div>
    <!-- 站点打卡弹窗 -->
    <StopOperateForm ref="stopFormRef" @success="handleSuccess" />
    <!-- 文件预览弹窗 -->
    <FilePreviewDialog ref="filePreviewRef" append-to-body />
  </Dialog>
</template>
