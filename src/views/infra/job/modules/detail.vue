<script lang="ts" setup>
import type { JobRespVO } from '@/api/infra/job'

import { getJob, getJobNextTimes } from '@/api/infra/job'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'InfraJobDetail' })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref({} as JobRespVO)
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
    <el-descriptions v-loading="detailLoading" :column="1" border>
      <el-descriptions-item label="任务编号" min-width="60">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="任务名称">
        {{ detailData.name }}
      </el-descriptions-item>
      <el-descriptions-item label="任务状态">
        <dict-tag :type="DICT_TYPE.INFRA_JOB_STATUS" :value="detailData.status" />
      </el-descriptions-item>
      <el-descriptions-item label="处理器的名字">
        {{ detailData.handlerName }}
      </el-descriptions-item>
      <el-descriptions-item label="处理器的参数">
        {{ detailData.handlerParam }}
      </el-descriptions-item>
      <el-descriptions-item label="Cron 表达式">
        {{ detailData.cronExpression }}
      </el-descriptions-item>
      <el-descriptions-item label="重试次数">
        {{ detailData.retryCount }}
      </el-descriptions-item>
      <el-descriptions-item label="重试间隔">
        {{ detailData.retryInterval + ' 毫秒' }}
      </el-descriptions-item>
      <el-descriptions-item label="监控超时时间">
        {{ (detailData.monitorTimeout ?? 0) > 0 ? detailData.monitorTimeout + ' 毫秒' : '未开启' }}
      </el-descriptions-item>
      <el-descriptions-item label="后续执行时间">
        <el-timeline>
          <el-timeline-item
            v-for="(nextTime, index) in nextTimes"
            :key="index"
            :timestamp="formatDateTime(nextTime)"
          >
            第 {{ index + 1 }} 次
          </el-timeline-item>
        </el-timeline>
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
