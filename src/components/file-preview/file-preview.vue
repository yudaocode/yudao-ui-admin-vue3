<script lang="ts" setup>
import type { FilePreviewDownloadHandler } from './utils'

import { useFileViewer } from './use-file-viewer'

defineOptions({ name: 'FilePreview' })

const props = withDefaults(
  defineProps<{
    url: string
    fileName?: string
    fileType?: string
    downloadable?: boolean
    /** 自定义下载：downloadable 为 true 时接管 viewer 的下载按钮，如 OA 下载前重新校验权限 */
    downloadHandler?: FilePreviewDownloadHandler
    height?: string
  }>(),
  {
    fileName: '',
    fileType: '',
    downloadable: false,
    downloadHandler: undefined,
    height: 'min(620px, 70vh)'
  }
)

const viewerRef = ref<HTMLDivElement>() // viewer 挂载点
const { errorMessage, errorTitle, messages, reload, status, unsupportedMessage } = useFileViewer(
  props,
  viewerRef
)
</script>

<template>
  <div
    class="relative box-border w-full min-w-0 max-w-full overflow-hidden border border-solid border-[var(--el-border-color-lighter)] rounded-[var(--el-border-radius-base)] bg-[var(--el-fill-color-lighter)]"
    :style="{ height }"
  >
    <!-- viewer 挂载点：mountViewer 会在其上创建 Shadow DOM 并接管内容，不能放 Vue 子节点 -->
    <div ref="viewerRef" class="h-full w-full"></div>
    <!-- 引擎加载、出错、无地址、受限格式时覆盖在挂载点上方；文档下载与解析进度由 viewer 自身展示 -->
    <div
      v-if="status !== 'loading' && status !== 'ready'"
      v-loading="status === 'engine'"
      class="absolute inset-0 flex items-center justify-center overflow-auto bg-[var(--el-fill-color-lighter)] p-16px"
      element-loading-background="transparent"
      :element-loading-text="messages.engineLoading"
    >
      <el-empty v-if="status === 'empty'" :description="messages.empty" :image-size="96" />
      <el-result
        v-else-if="status === 'unsupported'"
        icon="info"
        :sub-title="unsupportedMessage"
        :title="messages.unsupportedTitle"
      />
      <el-result
        v-else-if="errorTitle"
        icon="warning"
        :sub-title="errorMessage"
        :title="errorTitle"
      >
        <template #extra>
          <el-button type="primary" @click="reload">{{ messages.retry }}</el-button>
        </template>
      </el-result>
    </div>
  </div>
</template>
