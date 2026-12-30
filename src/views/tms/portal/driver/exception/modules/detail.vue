<!-- 司机端异常详情弹窗 -->
<script lang="ts" setup>
import type { DriverPortalExceptionRespVO } from '@/api/tms/portal/driver/exception'

import { getDriverException, getDriverExceptionPhoto } from '@/api/tms/portal/driver/exception'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'TmsDriverPortalExceptionDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<DriverPortalExceptionRespVO>()
const photoUrls = ref<string[]>([]) // 照片的临时地址，用完需要释放

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  clearPhotos()
  loading.value = true
  try {
    const data = await getDriverException(id)
    if (!data) {
      message.error('异常不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
    await loadPhotos(data)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 加载现场照片，单张失败不影响其它照片 */
async function loadPhotos(data: DriverPortalExceptionRespVO) {
  const results = await Promise.allSettled(
    data.photoIds.map((photoId) => getDriverExceptionPhoto(data.id, photoId))
  )
  photoUrls.value = results.flatMap((result) =>
    result.status === 'fulfilled' ? [URL.createObjectURL(result.value)] : []
  )
}

/** 释放照片的临时地址 */
function clearPhotos() {
  photoUrls.value.forEach((url) => URL.revokeObjectURL(url))
  photoUrls.value = []
}

/** 卸载时释放照片 */
onBeforeUnmount(clearPhotos)

/** 供父组件打开异常详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="异常详情" width="760px">
    <div v-loading="loading" class="min-h-200px">
      <ElDescriptions v-if="detailData" :column="2" border>
        <ElDescriptionsItem label="异常单号">{{ detailData.exceptionNo }}</ElDescriptionsItem>
        <ElDescriptionsItem label="异常类型">
          <DictTag :type="DICT_TYPE.TMS_EXCEPTION_TYPE" :value="detailData.exceptionType" />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="派车单号">{{ detailData.tripNo }}</ElDescriptionsItem>
        <ElDescriptionsItem label="订单号">{{ detailData.orderNo }}</ElDescriptionsItem>
        <ElDescriptionsItem label="处理进度">{{ detailData.portalProgress }}</ElDescriptionsItem>
        <ElDescriptionsItem label="上报时间">
          {{ formatDateTime(detailData.occurTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :span="2" label="问题描述">
          {{ detailData.description }}
        </ElDescriptionsItem>
        <ElDescriptionsItem :span="2" label="现场照片">
          <div class="flex flex-wrap gap-8px">
            <ElImage
              v-for="(url, index) in photoUrls"
              :key="url"
              :initial-index="index"
              :preview-src-list="photoUrls"
              :src="url"
              class="h-100px w-100px rounded-4px"
              fit="cover"
              preview-teleported
            />
          </div>
        </ElDescriptionsItem>
      </ElDescriptions>
    </div>
  </Dialog>
</template>
