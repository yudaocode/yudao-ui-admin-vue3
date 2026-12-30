<!-- 在途跟踪详情弹窗：节点流水、轨迹和照片，只读 -->
<script lang="ts" setup>
import type { TmsTrackEventRespVO, TmsTrackTrailRespVO } from '@/api/tms/transit/track'
import type { TmsTripRespVO } from '@/api/tms/dispatch/trip'

import dayjs from 'dayjs'

import { FilePreviewDialog } from '@/components/file-preview'
import { getTransitTrip } from '@/api/tms/dispatch/trip'
import { getTrackEventList, getTrackTrail } from '@/api/tms/transit/track'
import { DICT_TYPE, TmsExceptionReportSourceEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getFileNameFromUrl, isPdf } from '@/utils/file'
import { getImageUrls } from '@/views/tms/utils'

import TrailMap from './trail-map.vue'

defineOptions({ name: 'TmsTrackDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const activeTab = ref('event')
const trip = ref<TmsTripRespVO>()
const eventList = ref<TmsTrackEventRespVO[]>([])
const trail = ref<TmsTrackTrailRespVO>()
const filePreviewRef = ref<InstanceType<typeof FilePreviewDialog>>()
const photoList = computed(() => eventList.value.flatMap((event) => event.fileUrls || []))
const proxyCount = computed(() => eventList.value.filter(isProxy).length)
const drivingHours = computed(() => {
  if (!trip.value?.departTime) {
    return ''
  }
  const minutes = dayjs(trip.value.finishTime || undefined).diff(trip.value.departTime, 'minute')
  return `${(minutes / 60).toFixed(1)} 小时`
})

/** 是否为调度代司机操作 */
function isProxy(event: TmsTrackEventRespVO) {
  return event.operatorSource === TmsExceptionReportSourceEnum.DISPATCHER
}

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  activeTab.value = 'event'
  trip.value = undefined
  eventList.value = []
  trail.value = undefined
  loading.value = true
  try {
    const [tripData, events, trailData] = await Promise.all([
      getTransitTrip(id),
      getTrackEventList(id),
      getTrackTrail(id)
    ])
    if (!tripData) {
      message.error('派车单不存在')
      dialogVisible.value = false
      return
    }
    trip.value = tripData
    eventList.value = events
    trail.value = trailData
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 预览 PDF 文件 */
function handlePreview(url: string) {
  filePreviewRef.value?.open({ url, fileName: getFileNameFromUrl(url), downloadable: true })
}

/** 供父组件打开在途跟踪详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="960px" title="在途跟踪详情">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="trip">
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ trip.no }}</span>
          <DictTag :type="DICT_TYPE.TMS_TRIP_STATUS" :value="trip.status" />
          <span class="text-gray-500">
            {{ trip.vehicleNo }} · {{ trip.driverName }} · {{ trip.routeSummary }}
          </span>
        </div>
        <ElRow :gutter="16" class="mb-16px text-center">
          <ElCol :span="8"><ElStatistic :value="drivingHours" title="已发车时长" /></ElCol>
          <ElCol :span="8">
            <ElStatistic
              :value="`${trip.finishedStopCount} / ${trip.stopCount}`"
              title="站点进度"
            />
          </ElCol>
          <ElCol :span="8"><ElStatistic :value="`${proxyCount} 次`" title="调度代操作" /></ElCol>
        </ElRow>
        <TrailMap v-if="trail" :trail="trail" class="mb-16px" />
        <ElTabs v-model="activeTab">
          <ElTabPane :label="`节点流水（${eventList.length}）`" name="event">
            <ElEmpty v-if="eventList.length === 0" :image-size="80" description="暂无节点" />
            <ElTimeline v-else class="mt-12px">
              <ElTimelineItem
                v-for="event in eventList"
                :key="event.id"
                :timestamp="formatDateTime(event.eventTime)"
                placement="top"
                type="primary"
              >
                <div class="flex items-center gap-8px">
                  <DictTag :type="DICT_TYPE.TMS_TRACK_EVENT_TYPE" :value="event.eventType" />
                  <span>{{ event.address }}</span>
                  <ElTag :type="isProxy(event) ? 'warning' : 'primary'">
                    {{ isProxy(event) ? '调度代操作' : '司机本人' }} {{ event.operatorName }}
                  </ElTag>
                  <ElTag v-if="event.supplement" type="info">补录</ElTag>
                </div>
                <div
                  v-if="event.fileUrls?.length"
                  class="mt-4px flex flex-wrap items-center gap-8px"
                >
                  <ElImage
                    v-for="(url, index) in getImageUrls(event.fileUrls)"
                    :key="url"
                    :initial-index="index"
                    :preview-src-list="getImageUrls(event.fileUrls)"
                    :src="url"
                    class="h-60px w-60px"
                    fit="cover"
                    preview-teleported
                  />
                  <ElLink
                    v-for="url in event.fileUrls.filter((item) => isPdf(item))"
                    :key="url"
                    type="primary"
                    @click="handlePreview(url)"
                  >
                    {{ getFileNameFromUrl(url) }}
                  </ElLink>
                </div>
                <div class="mt-4px text-12px text-gray-500">
                  <span v-if="event.orderNo" class="mr-8px">订单 {{ event.orderNo }}</span>
                  <span v-if="event.longitude" class="mr-8px">
                    坐标 {{ event.longitude }}, {{ event.latitude }}
                  </span>
                  <span>{{ event.remark }}</span>
                </div>
              </ElTimelineItem>
            </ElTimeline>
          </ElTabPane>
          <ElTabPane :label="`关联订单（${trip.orderCount}）`" name="order">
            <ElTable :data="trip.orders" border>
              <ElTableColumn align="center" label="订单号" prop="orderNo" min-width="170" />
              <ElTableColumn align="center" label="货主" prop="customerName" min-width="140" />
              <ElTableColumn align="center" label="回单状态" width="120">
                <template #default="{ row }">
                  <DictTag
                    v-if="row.receiptStatus != null"
                    :type="DICT_TYPE.TMS_RECEIPT_STATUS"
                    :value="row.receiptStatus"
                  />
                  <span v-else>未签收</span>
                </template>
              </ElTableColumn>
            </ElTable>
          </ElTabPane>
          <ElTabPane :label="`现场照片（${photoList.length}）`" name="photo">
            <ElEmpty v-if="photoList.length === 0" :image-size="80" description="暂无照片" />
            <div class="flex flex-wrap items-center gap-8px">
              <ElImage
                v-for="(url, index) in getImageUrls(photoList)"
                :key="url"
                :initial-index="index"
                :preview-src-list="getImageUrls(photoList)"
                :src="url"
                class="h-120px w-120px"
                fit="cover"
                preview-teleported
              />
              <ElLink
                v-for="url in photoList.filter((item) => isPdf(item))"
                :key="url"
                type="primary"
                @click="handlePreview(url)"
              >
                {{ getFileNameFromUrl(url) }}
              </ElLink>
            </div>
          </ElTabPane>
        </ElTabs>
      </template>
    </div>
    <!-- 文件预览弹窗 -->
    <FilePreviewDialog ref="filePreviewRef" append-to-body />
  </Dialog>
</template>
