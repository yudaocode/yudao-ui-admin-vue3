<template>
  <div
    class="relative inline-block"
    @mouseenter="showTooltipHandler"
    @mouseleave="hideTooltipHandler"
  >
    <!-- 文件上传按钮 -->
    <el-button
      circle
      class="upload-btn relative transition-all-200ms"
      :class="{ 'has-files': fileList.length > 0 }"
      :title="fileList.length >= limit ? `最多 ${limit} 个附件` : '添加附件'"
      aria-label="添加附件"
      :disabled="disabled || fileList.length >= limit"
      @click="triggerFileInput"
    >
      <Icon icon="ep:paperclip" :size="16" />
      <!-- 文件数量徽章 -->
      <span
        v-if="fileList.length > 0"
        class="absolute -top-1 -right-1 bg-red-500 text-white text-10px px-1 rounded-8px min-w-4 h-4 flex items-center justify-center leading-none font-medium"
      >
        {{ fileList.length }}
      </span>
    </el-button>

    <!-- 隐藏的文件输入框 -->
    <input
      ref="fileInputRef"
      type="file"
      multiple
      style="display: none"
      :accept="acceptTypes"
      @change="handleFileSelect"
    />

    <!-- Hover 显示的文件列表 -->
    <div
      v-if="fileList.length > 0 && showTooltip"
      class="file-tooltip"
      @mouseenter="showTooltipHandler"
      @mouseleave="hideTooltipHandler"
    >
      <div class="tooltip-arrow"></div>
      <div class="max-h-200px overflow-y-auto file-list">
        <div
          v-for="(file, index) in fileList"
          :key="index"
          class="flex items-center justify-between p-2 mb-1 bg-[var(--el-fill-color-light)] rounded-6px text-12px transition-all-200ms last:mb-0 hover:bg-[var(--el-fill-color)]"
          :class="{ 'opacity-70': file.uploading }"
        >
          <div class="flex items-center flex-1 min-w-0">
            <Icon
              :icon="getFileIcon(file.name)"
              class="text-[var(--el-color-primary)] mr-2 flex-shrink-0"
            />
            <span
              class="font-medium text-[var(--el-text-color-primary)] mr-1 overflow-hidden text-ellipsis whitespace-nowrap flex-1"
            >
              {{ file.name }}
            </span>
            <span
              v-if="file.size !== undefined"
              class="text-[var(--el-text-color-secondary)] flex-shrink-0 text-11px"
            >
              ({{ formatFileSize(file.size) }})
            </span>
          </div>
          <div class="flex items-center gap-1 flex-shrink-0 ml-2">
            <el-progress
              v-if="file.uploading"
              :percentage="file.progress || 0"
              :show-text="false"
              size="small"
              class="w-60px"
            />
            <el-button
              v-else-if="!disabled"
              link
              type="danger"
              size="small"
              @click="removeFile(index)"
            >
              <Icon icon="ep:close" :size="12" />
            </el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useUpload } from '@/components/UploadFile/src/useUpload'
import { formatFileSize, getFileIcon, getFileNameFromUrl } from '@/utils/file'

export interface FileItem {
  name: string
  size?: number // 回填的附件（如编辑后重发）没有大小
  url?: string
  uploading?: boolean
  progress?: number
  raw?: File
}

defineOptions({ name: 'SessionFileUpload' })

const props = defineProps({
  modelValue: {
    type: Array as PropType<string[]>,
    default: () => []
  },
  limit: {
    type: Number,
    default: 5
  },
  maxSize: {
    type: Number,
    default: 10 // MB
  },
  acceptTypes: {
    type: String,
    default: '.jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx,.csv,.md'
  },
  disabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const fileInputRef = ref<HTMLInputElement>()
const fileList = ref<FileItem[]>([]) // 文件列表：含上传中的文件，v-model 是其中已上传的地址
const uploading = computed(() => fileList.value.some((item) => item.uploading)) // 是否有文件上传中
const showTooltip = ref(false) // 控制 tooltip 显示
const hideTimer = ref<NodeJS.Timeout | null>(null) // 隐藏延迟定时器
const message = useMessage()
const { httpRequest } = useUpload()

/** 已上传的地址 */
const getUploadedUrls = () =>
  fileList.value.map((item) => item.url).filter((url): url is string => !!url)

/** 监听 v-model 变化：外部回填或清空附件时（如编辑后重发、发送后清空），按地址重建文件列表 */
watch(
  () => props.modelValue,
  (urls) => {
    const uploadedUrls = getUploadedUrls()
    // 自己发出的更新，文件列表已是最新
    if (urls.length === uploadedUrls.length && urls.every((url, i) => url === uploadedUrls[i])) {
      return
    }
    fileList.value = urls.map(
      (url) =>
        fileList.value.find((item) => item.url === url) || { name: getFileNameFromUrl(url), url }
    )
  },
  { immediate: true, deep: true }
)

/** 触发文件选择 */
const triggerFileInput = () => {
  fileInputRef.value?.click()
}

/** 显示 tooltip */
const showTooltipHandler = () => {
  if (hideTimer.value) {
    clearTimeout(hideTimer.value)
    hideTimer.value = null
  }
  showTooltip.value = true
}

/** 隐藏 tooltip */
const hideTooltipHandler = () => {
  hideTimer.value = setTimeout(() => {
    showTooltip.value = false
    hideTimer.value = null
  }, 300) // 300ms 延迟隐藏
}

/** 处理文件选择 */
const handleFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files || [])
  if (files.length === 0) {
    return
  }
  // 检查总文件数是否超过限制
  if (files.length + fileList.value.length > props.limit) {
    message.error(`最多只能上传 ${props.limit} 个文件`)
    target.value = '' // 清空输入
    return
  }
  // 处理每个文件
  files.forEach((file) => {
    if (file.size > props.maxSize * 1024 * 1024) {
      message.error(`文件 ${file.name} 大小超过 ${props.maxSize}MB`)
      return
    }
    fileList.value.push({
      name: file.name,
      size: file.size,
      uploading: true,
      progress: 0,
      raw: file
    })
    // 立即开始上传；取回响应式对象，保证进度、状态更新到视图
    uploadFile(fileList.value[fileList.value.length - 1])
  })

  // 清空 input 值，允许重复选择相同文件
  target.value = ''
}

/** 上传文件 */
const uploadFile = async (fileItem: FileItem) => {
  // 模拟上传进度
  const progressInterval = setInterval(() => {
    if (fileItem.progress! < 90) {
      fileItem.progress = (fileItem.progress || 0) + Math.random() * 10
    }
  }, 100)
  try {
    // 调用上传接口
    const response = await httpRequest({
      file: fileItem.raw!,
      filename: fileItem.name
    } as any)
    fileItem.uploading = false
    fileItem.progress = 100
    fileItem.url = (response as any).data
    // 上传期间文件列表已被外部重建时，不再回填
    if (fileList.value.includes(fileItem)) {
      updateModelValue()
    }
  } catch {
    message.error(`文件 ${fileItem.name} 上传失败`)
    // 移除上传失败的文件
    const index = fileList.value.indexOf(fileItem)
    if (index > -1) {
      fileList.value.splice(index, 1)
    }
  } finally {
    clearInterval(progressInterval)
  }
}

/** 删除文件 */
const removeFile = (index: number) => {
  fileList.value.splice(index, 1)
  updateModelValue()
}

/** 更新 v-model */
const updateModelValue = () => {
  emit('update:modelValue', getUploadedUrls())
}

defineExpose({ uploading }) // 提供 uploading 状态，上传中时不允许发送

// 组件销毁时清理定时器
onUnmounted(() => {
  if (hideTimer.value) {
    clearTimeout(hideTimer.value)
  }
})
</script>

<style scoped>
/* 上传按钮样式 */
.upload-btn {
  --el-button-bg-color: transparent;
  --el-button-border-color: transparent;
  --el-button-hover-bg-color: var(--el-fill-color-light);
  --el-button-hover-border-color: transparent;

  color: var(--el-text-color-regular);
}

.upload-btn.has-files {
  --el-button-hover-bg-color: var(--el-color-primary-light-9);

  color: var(--el-color-primary);
}

.file-tooltip {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  z-index: 1000;
  width: max-content;
  max-width: min(320px, calc(100vw - 32px));
  min-width: min(240px, calc(100vw - 32px));
  padding: 8px;
  background: var(--el-bg-color-overlay);
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgb(0 0 0 / 15%);
  animation: fadeInDown 0.2s ease;
}

.tooltip-arrow {
  position: absolute;
  right: 11px;
  bottom: -5px;
  width: 0;
  height: 0;
  border-top: 5px solid var(--el-border-color-light);
  border-right: 5px solid transparent;
  border-left: 5px solid transparent;
}

/* Tooltip 箭头伪元素 */
.tooltip-arrow::after {
  position: absolute;
  bottom: 1px;
  left: -4px;
  width: 0;
  height: 0;
  border-top: 4px solid var(--el-bg-color-overlay);
  border-right: 4px solid transparent;
  border-left: 4px solid transparent;
  content: '';
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(4px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 滚动条样式 */
.file-list::-webkit-scrollbar {
  width: 4px;
}

.file-list::-webkit-scrollbar-track {
  background: transparent;
}

.file-list::-webkit-scrollbar-thumb {
  background: var(--el-border-color-light);
  border-radius: 2px;
}

.file-list::-webkit-scrollbar-thumb:hover {
  background: var(--el-border-color);
}
</style>
