<!-- AI 会话用户消息的附件：文件名标签，有访问地址时可点击打开 -->
<script setup lang="ts">
import type { AiSessionMessageRespVO } from '@/api/ai1/session/message'

import { getFileIcon } from '@/utils/file'
import { openSafeUrl } from '@/utils/url'

defineOptions({ name: 'SessionMessageFiles' })

defineProps<{
  attachments?: AiSessionMessageRespVO['attachments']
}>()

/** 点击文件 */
function handleFileClick(url?: string) {
  openSafeUrl(url)
}
</script>

<template>
  <div
    v-if="attachments && attachments.length > 0"
    class="mt-6px flex flex-wrap justify-end gap-6px"
  >
    <div
      v-for="(item, index) in attachments"
      :key="index"
      class="max-w-240px flex items-center gap-4px border border-[var(--el-border-color-lighter)] rounded-8px border-solid bg-[var(--el-fill-color-light)] px-8px py-4px text-12px text-[var(--el-text-color-regular)]"
      :class="{
        'cursor-pointer hover:(border-[var(--el-color-primary-light-5)] text-[var(--el-color-primary)])':
          !!item.url
      }"
      :title="item.name"
      @click="handleFileClick(item.url)"
    >
      <Icon :icon="getFileIcon(item.name)" :size="14" class="flex-shrink-0" />
      <span class="truncate">{{ item.name }}</span>
    </div>
  </div>
</template>
