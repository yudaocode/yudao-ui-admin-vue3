<!-- 切屏与监考指令的时间线 -->
<script lang="ts" setup>
import type { ExamAnswerEventRespVO } from '@/api/exam/examination/monitor'

import { getAnswerEventList } from '@/api/exam/examination/monitor'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'ExamEventTimeline' })

const dialogVisible = ref(false)
const loading = ref(false)
const nickname = ref('')
const list = ref<ExamAnswerEventRespVO[]>([])

/** 打开弹窗 */
async function open(row: { id: number; nickname?: string }) {
  nickname.value = row.nickname ?? ''
  list.value = []
  dialogVisible.value = true
  loading.value = true
  try {
    list.value = await getAnswerEventList(row.id)
  } catch {
    // 加载失败时，请求层已提示原因，关闭空弹窗
    dialogVisible.value = false
  } finally {
    loading.value = false
  }
}

/** 供父组件打开时间线弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`${nickname}的考场记录`" width="560">
    <div v-loading="loading" class="min-h-100px">
      <ElTimeline v-if="list.length > 0">
        <ElTimelineItem
          v-for="item in list"
          :key="item.id"
          :timestamp="formatDateTime(item.createTime)"
          placement="top"
        >
          <DictTag :type="DICT_TYPE.EXAM_EVENT_TYPE" :value="item.eventType" />
          <span v-if="item.payload?.minutes" class="ml-8px">{{ item.payload.minutes }} 分钟</span>
          <div v-if="item.payload?.message" class="mt-6px break-words">
            {{ item.payload.message }}
          </div>
          <div
            v-if="item.operatorUserName"
            class="mt-6px text-12px text-[var(--el-text-color-secondary)]"
          >
            操作人：{{ item.operatorUserName }}
          </div>
        </ElTimelineItem>
      </ElTimeline>
      <ElEmpty v-else-if="!loading" description="暂无记录" />
    </div>
  </Dialog>
</template>
