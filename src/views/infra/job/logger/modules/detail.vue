<script lang="ts" setup>
import type { JobLogRespVO } from '@/api/infra/job-log'

import { getJobLog } from '@/api/infra/job-log'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateRangeText } from '@/utils/date'

defineOptions({ name: 'JobLogDetail' })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref({} as JobLogRespVO)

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
    <el-descriptions v-loading="detailLoading" :column="1" border>
      <el-descriptions-item label="日志编号" min-width="60">
        {{ detailData.id }}
      </el-descriptions-item>
      <el-descriptions-item label="任务编号">
        {{ detailData.jobId }}
      </el-descriptions-item>
      <el-descriptions-item label="处理器的名字">
        {{ detailData.handlerName }}
      </el-descriptions-item>
      <el-descriptions-item label="处理器的参数">
        {{ detailData.handlerParam }}
      </el-descriptions-item>
      <el-descriptions-item label="第几次执行">
        {{ detailData.executeIndex }}
      </el-descriptions-item>
      <el-descriptions-item label="执行时间">
        {{ formatDateRangeText(detailData.beginTime, detailData.endTime, 'YYYY-MM-DD HH:mm:ss') }}
      </el-descriptions-item>
      <el-descriptions-item label="执行时长">
        {{ detailData.duration + ' 毫秒' }}
      </el-descriptions-item>
      <el-descriptions-item label="任务状态">
        <dict-tag :type="DICT_TYPE.INFRA_JOB_LOG_STATUS" :value="detailData.status" />
      </el-descriptions-item>
      <el-descriptions-item label="执行结果">
        {{ detailData.result }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
