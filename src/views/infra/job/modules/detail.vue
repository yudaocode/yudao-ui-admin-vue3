<script lang="ts" setup>
import type { JobRespVO } from '@/api/infra/job'

import { getJob, getJobNextTimes } from '@/api/infra/job'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'InfraJobDetail' })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref<Partial<JobRespVO>>({})
const nextTimes = ref<Date[]>([])

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  if (!id) {
    return
  }
  detailLoading.value = true
  try {
    detailData.value = await getJob(id)
    nextTimes.value = await getJobNextTimes(id)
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
      <ElDescriptionsItem label="任务编号" min-width="60">
        {{ detailData.id }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="任务名称">
        {{ detailData.name }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="任务状态">
        <dict-tag
          v-if="detailData.status !== undefined"
          :type="DICT_TYPE.INFRA_JOB_STATUS"
          :value="detailData.status"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="处理器的名字">
        {{ detailData.handlerName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="处理器的参数">
        {{ detailData.handlerParam }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="Cron 表达式">
        {{ detailData.cronExpression }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="重试次数">
        {{ detailData.retryCount }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="重试间隔">
        {{ detailData.retryInterval + ' 毫秒' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="监控超时时间">
        {{ (detailData.monitorTimeout ?? 0) > 0 ? detailData.monitorTimeout + ' 毫秒' : '未开启' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="后续执行时间">
        <ElTimeline>
          <ElTimelineItem
            v-for="(nextTime, index) in nextTimes"
            :key="index"
            :timestamp="formatDateTime(nextTime)"
          >
            第 {{ index + 1 }} 次
          </ElTimelineItem>
        </ElTimeline>
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
