<!-- 作业提交轮次列表 -->
<script lang="ts" setup>
// TODO @AI：这个是不是放到对应的模块噢？
import type { LmsHomeworkRespVO } from '@/api/lms/teaching/homework'

import { LMS_DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import AttachmentList from './attachment-list.vue'

defineOptions({ name: 'LmsHomeworkHistory' })

defineProps<{
  list: LmsHomeworkRespVO[] // 提交轮次，按轮次倒序
}>()
</script>

<template>
  <ElTimeline v-if="list.length" class="!pl-4px">
    <ElTimelineItem
      v-for="item in list"
      :key="item.id"
      :timestamp="formatDateTime(item.submitTime)"
    >
      <div class="mb-8px flex items-center gap-8px">
        <span class="font-bold">第 {{ item.attemptIndex }} 次提交</span>
        <DictTag :type="LMS_DICT_TYPE.HOMEWORK_STATUS" :value="item.status" />
        <span v-if="item.score != null">得分：{{ item.score }}</span>
      </div>
      <p v-if="item.content" class="mb-8px whitespace-pre-wrap break-words">{{ item.content }}</p>
      <AttachmentList :files="item.attachments" />
      <ElAlert
        v-if="item.comment"
        :closable="false"
        :description="item.comment"
        :title="`${item.graderNickname || '讲师'}的评语`"
        class="!mt-8px"
        type="info"
      />
    </ElTimelineItem>
  </ElTimeline>
</template>
