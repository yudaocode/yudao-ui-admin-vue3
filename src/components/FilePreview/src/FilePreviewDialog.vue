<template>
  <Dialog v-model="dialogVisible" class="file-preview-dialog" :title="title" width="1000px">
    <div class="file-preview-dialog__content">
      <!-- 关闭时立即卸载预览，销毁 viewer 和当前文档 -->
      <FilePreview
        v-if="dialogVisible && previewOptions"
        :downloadable="previewOptions.downloadable"
        :download-handler="previewOptions.downloadHandler"
        :file-name="previewOptions.fileName"
        :file-type="previewOptions.fileType"
        height="100%"
        :url="previewOptions.url"
      />
    </div>
  </Dialog>
</template>

<script lang="ts" setup>
import { useLocaleStore } from '@/store/modules/locale'
import FilePreview from './FilePreview.vue'
import { getFilePreviewMessages, type FilePreviewOptions } from './utils'

defineOptions({ name: 'FilePreviewDialog' })

const localeStore = useLocaleStore()

const dialogVisible = ref(false) // 弹窗的是否展示
const previewOptions = ref<FilePreviewOptions>() // 当前预览的文件

const title = computed(
  () =>
    previewOptions.value?.fileName ||
    getFilePreviewMessages(localeStore.getCurrentLocale.lang).dialogTitle
)

/** 打开文件预览；弹窗已打开时切换为新文件 */
const open = (options: FilePreviewOptions) => {
  previewOptions.value = { ...options }
  dialogVisible.value = true
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗
</script>

<style lang="scss">
.file-preview-dialog {
  max-width: calc(100vw - 32px);

  .file-preview-dialog__content {
    height: min(72vh, 760px);
  }

  // 全屏时让预览区域占满标题栏以下的剩余高度
  &.is-fullscreen {
    display: flex;
    max-width: none;
    flex-direction: column;

    .#{$elNamespace}-dialog__body,
    .#{$elNamespace}-dialog__body > div {
      display: flex;
      min-height: 0;
      flex: 1;
      flex-direction: column;
    }

    .file-preview-dialog__content {
      height: auto;
      min-height: 0;
      flex: 1;
    }
  }
}
</style>
