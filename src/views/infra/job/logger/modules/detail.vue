<script lang="ts" setup>
import type { JobLogRespVO } from '@/api/infra/job-log'

import { getJobLog } from '@/api/infra/job-log'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateRangeText } from '@/utils/date'

defineOptions({ name: 'JobLogDetail' })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref<Partial<JobLogRespVO>>({})

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  if (!id) {
    return
  }
  detailLoading.value = true
  try {
    detailData.value = await getJobLog(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    detailLoading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="任务详细" width="700px">
    <ElDescriptions v-loading="detailLoading" :column="1" border>
      <ElDescriptionsItem label="日志编号" min-width="60">
        {{ detailData.id }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="任务编号">
        {{ detailData.jobId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="处理器的名字">
        {{ detailData.handlerName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="处理器的参数">
        {{ detailData.handlerParam }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="第几次执行">
        {{ detailData.executeIndex }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="执行时间">
        {{ formatDateRangeText(detailData.beginTime, detailData.endTime, 'YYYY-MM-DD HH:mm:ss') }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="执行时长">
        {{ detailData.duration + ' 毫秒' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="任务状态">
        <dict-tag
          v-if="detailData.status !== undefined"
          :type="DICT_TYPE.INFRA_JOB_LOG_STATUS"
          :value="detailData.status"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="执行结果">
        {{ detailData.result }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
