<!-- 答疑内容：正文与图片 -->
<script lang="ts" setup>
// TODO @AI：这个是不是放到对应模块里合适点噢；
import type { LmsCourseQaRespVO } from '@/api/lms/teaching/qa'

import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'LmsQaContent' })

defineProps<{ qa: LmsCourseQaRespVO }>()
</script>

<template>
  <div>
    <div class="mb-4px flex items-center gap-8px text-13px">
      <span class="font-bold">{{ qa.nickname }}</span>
      <ElTag v-if="qa.lecturerReply" size="small" type="success">讲师</ElTag>
      <span class="text-[var(--el-text-color-secondary)]">{{ formatDateTime(qa.createTime) }}</span>
    </div>
    <p class="whitespace-pre-wrap break-words">{{ qa.content }}</p>
    <div v-if="qa.picUrls?.length" class="mt-8px flex flex-wrap gap-8px">
      <ElImage
        v-for="(url, index) in qa.picUrls"
        :key="url"
        :initial-index="index"
        :preview-src-list="qa.picUrls"
        :src="url"
        class="h-80px w-80px rounded-4px"
        fit="cover"
        preview-teleported
      />
    </div>
  </div>
</template>
