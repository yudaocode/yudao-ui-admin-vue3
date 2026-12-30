<!-- 货主端轨迹、电子回单、异常进度弹窗 -->
<script lang="ts" setup>
import type {
  ShipperPortalExceptionRespVO,
  ShipperPortalPodRespVO,
  ShipperPortalTimelineRespVO,
  ShipperPortalTransitPageRespVO
} from '@/api/tms/portal/shipper/transit'

import {
  downloadPod,
  getExceptionList,
  getPodList,
  getTimeline
} from '@/api/tms/portal/shipper/transit'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import download from '@/utils/download'
import { formatMeasure } from '@/views/tms/utils'

defineOptions({ name: 'TmsShipperPortalTransitDetail' })

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref('timeline')
const order = ref<ShipperPortalTransitPageRespVO>()
const batches = ref<ShipperPortalTimelineRespVO[]>([])
const pods = ref<ShipperPortalPodRespVO[]>([])
const exceptions = ref<ShipperPortalExceptionRespVO[]>([])

/** 打开弹窗 */
async function open(row: ShipperPortalTransitPageRespVO) {
  dialogVisible.value = true
  activeTab.value = 'timeline'
  order.value = row
  batches.value = []
  pods.value = []
  exceptions.value = []
  loading.value = true
  try {
    const [timelineData, podData, exceptionData] = await Promise.all([
      getTimeline(row.orderId),
      getPodList(row.orderId),
      getExceptionList(row.orderId)
    ])
    batches.value = timelineData
    pods.value = podData
    exceptions.value = exceptionData
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 下载电子回单 */
async function handleDownload(row: ShipperPortalPodRespVO) {
  const data = await downloadPod(order.value!.orderId, row.podId!)
  download.file(data, row.fileName)
}

/** 供父组件打开轨迹与电子回单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="860px" title="轨迹与电子回单">
    <div v-loading="loading" class="min-h-200px">
      <div v-if="order" class="mb-12px flex items-center gap-8px">
        <span class="text-18px font-bold">{{ order.orderNo }}</span>
        <DictTag :type="DICT_TYPE.TMS_ORDER_STATUS" :value="order.status" />
        <span class="text-gray-500"> {{ order.originCity }} → {{ order.destinationCity }} </span>
      </div>
      <ElTabs v-model="activeTab">
        <ElTabPane label="运输轨迹" name="timeline">
          <ElEmpty v-if="batches.length === 0" description="订单还未配载" />
          <div v-for="batch in batches" :key="batch.batchIndex" class="mb-16px">
            <div class="mb-12px font-bold">
              第 {{ batch.batchIndex }} 批 ·
              {{ formatMeasure(batch.batchQuantity, batch.measureType) }}
            </div>
            <ElTimeline>
              <ElTimelineItem
                v-for="(node, index) in batch.nodes"
                :key="index"
                :hollow="!node.finished"
                :timestamp="node.finished ? formatDateTime(node.nodeTime) : '未到达'"
                :type="node.finished ? 'success' : 'info'"
              >
                {{ node.nodeName }}
                <span class="ml-8px text-gray-500">{{ node.city }}</span>
              </ElTimelineItem>
            </ElTimeline>
          </div>
        </ElTabPane>
        <ElTabPane :label="`电子回单（${pods.length}）`" name="pod">
          <ElTable :data="pods" border empty-text="暂无回单">
            <ElTableColumn align="center" label="批次" width="80">
              <template #default="{ row }">第 {{ row.batchIndex }} 批</template>
            </ElTableColumn>
            <ElTableColumn align="center" label="文件" prop="fileName" min-width="180" />
            <ElTableColumn align="center" label="签收人" prop="signerName" width="110" />
            <ElTableColumn align="center" label="签收时间" prop="signTime" width="170">
              <template #default="{ row }">
                {{ formatDateTime(row.signTime) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="状态" prop="statusName" width="120" />
            <ElTableColumn align="center" label="操作" width="90">
              <template #default="{ row }">
                <ElButton
                  v-if="row.downloadable"
                  v-hasPermi="['tms:portal-shipper-transit:download']"
                  link
                  type="primary"
                  @click="handleDownload(row)"
                >
                  下载
                </ElButton>
              </template>
            </ElTableColumn>
          </ElTable>
        </ElTabPane>
        <ElTabPane :label="`异常进度（${exceptions.length}）`" name="exception">
          <ElTable :data="exceptions" border empty-text="没有异常">
            <ElTableColumn align="center" label="异常单号" prop="exceptionNo" min-width="170" />
            <ElTableColumn align="center" label="类型" prop="exceptionType" width="100">
              <template #default="{ row }">
                <DictTag :type="DICT_TYPE.TMS_EXCEPTION_TYPE" :value="row.exceptionType" />
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="发生时间" prop="occurTime" width="170">
              <template #default="{ row }">
                {{ formatDateTime(row.occurTime) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="处理进度" prop="portalProgress" width="110" />
            <ElTableColumn align="center" label="处理完成时间" prop="closedTime" width="170">
              <template #default="{ row }">
                {{ formatDateTime(row.closedTime) }}
              </template>
            </ElTableColumn>
          </ElTable>
        </ElTabPane>
      </ElTabs>
    </div>
  </Dialog>
</template>
