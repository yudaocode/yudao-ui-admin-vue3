<!-- 附件列表，点击时下载 -->
<script lang="ts" setup>
import type { LmsFileRespVO } from '@/api/lms/file'

import { downloadFileFromUrl } from '@/utils/download'
import { formatFileSize, getFileNameFromUrl } from '@/utils/file'

defineOptions({ name: 'LmsAttachmentList' })

defineProps<{
  files?: LmsFileRespVO[] // 附件列表
}>()

const emit = defineEmits<{
  download: [file: LmsFileRespVO] // 点击下载附件，用于记录下载日志
}>()

/** 获得附件的展示名称，没有文件名时使用访问地址中的文件名 */
function getFileName(file: LmsFileRespVO) {
  return file.name || getFileNameFromUrl(file.url)
}

/** 下载附件 */
async function handleDownload(file: LmsFileRespVO) {
  emit('download', file)
  await downloadFileFromUrl({ source: file.url!, fileName: getFileName(file) })
}
</script>

<template>
  <div v-if="files?.length" class="flex flex-col items-start gap-4px">
    <ElButton
      v-for="(file, index) in files"
      :key="index"
      :disabled="!file.url"
      class="!ml-0"
      link
      type="primary"
      @click="handleDownload(file)"
    >
      <Icon class="mr-5px" icon="ep:document" />
      {{ getFileName(file) }}
      <span v-if="file.fileSize" class="ml-8px text-[var(--el-text-color-secondary)]">
        {{ formatFileSize(file.fileSize) }}
      </span>
    </ElButton>
  </div>
</template>
