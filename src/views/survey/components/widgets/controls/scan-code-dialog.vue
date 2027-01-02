<!-- 扫码识别：识别条码、二维码图片，或用摄像头扫描；识别库在首次使用时才加载 -->
<script lang="ts" setup>
import type { SurveyTextKey } from '@/views/survey/utils'

import { trimBlank } from '@/utils'
import { openFilePicker, useSurveyText } from '@/views/survey/utils'

defineOptions({ name: 'SurveyScanCodeDialog' })

defineProps<{
  title?: string // 弹窗标题，缺省时为「扫码填写」
}>()

const emit = defineEmits<{ success: [text: string] }>()

const dialogVisible = defineModel<boolean>({ default: false })

const SCAN_MODES: { label: SurveyTextKey; value: string }[] = [
  { label: 'scanImage', value: 'image' },
  { label: 'scanCamera', value: 'camera' }
]
const CAMERA_ERRORS: Record<string, SurveyTextKey> = {
  NotAllowedError: 'scanCameraDenied',
  NotFoundError: 'scanCameraMissing',
  NotReadableError: 'scanCameraBusy'
} // 摄像头启动失败的异常名 → 提示

const t = useSurveyText()

const mode = ref('image')
const imageInputRef = ref<HTMLInputElement>()
const imageLoading = ref(false)
const imageError = ref('')
const videoRef = ref<HTMLVideoElement>()
const cameraLoading = ref(false)
const cameraError = ref('')

let sessionId = 0 // 每次停止识别后递增，用于忽略此前未完成的异步操作
let stream: MediaStream | undefined // 正在使用的摄像头视频流
let scanControls: { stop: () => void } | undefined // 连续识别的控制器

/** 创建识别器，支持二维码与常见条形码 */
async function createReader() {
  const [{ BrowserMultiFormatReader }, { DecodeHintType }] = await Promise.all([
    import('@zxing/browser'),
    import('@zxing/library')
  ])
  return new BrowserMultiFormatReader(new Map([[DecodeHintType.TRY_HARDER, true]]))
}

/** 关闭视频流，熄灭摄像头 */
function stopStream(value?: MediaStream) {
  value?.getTracks().forEach((track) => track.stop())
}

/** 停止识别，并释放摄像头 */
function stopScan() {
  sessionId++
  scanControls?.stop()
  scanControls = undefined
  stopStream(stream)
  stream = undefined
  imageLoading.value = false
  cameraLoading.value = false
}

/** 回填识别结果；输入框只有一行，换行转为空格。没有内容时返回 false */
function handleResult(value: string): boolean {
  const text = trimBlank(value.replace(/\s*[\r\n]+\s*/g, ' '))
  if (!text) {
    return false
  }
  emit('success', text)
  dialogVisible.value = false
  return true
}

/** 识别选择的图片 */
async function handleImage(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // 允许再次选择同一张图片
  if (!file) {
    return
  }
  stopScan()
  const currentId = sessionId
  imageError.value = ''
  imageLoading.value = true
  const url = URL.createObjectURL(file)
  let failedText = t('scanLoadFailed')
  try {
    const reader = await createReader()
    failedText = t('scanImageFailed')
    const result = await reader.decodeFromImageUrl(url)
    if (currentId === sessionId && !handleResult(result.getText())) {
      imageError.value = t('scanImageFailed')
    }
  } catch {
    // 图片无法读取或没有识别到内容时，识别库都会抛出异常
    if (currentId === sessionId) {
      imageError.value = failedText
    }
  } finally {
    URL.revokeObjectURL(url)
    if (currentId === sessionId) {
      imageLoading.value = false
    }
  }
}

/** 启动摄像头并连续识别，优先使用后置摄像头 */
async function startCamera() {
  stopScan()
  const currentId = sessionId
  cameraError.value = ''
  if (!window.isSecureContext) {
    cameraError.value = t('scanInsecure')
    return
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    cameraError.value = t('scanUnsupported')
    return
  }
  cameraLoading.value = true
  let failedText = t('scanLoadFailed')
  try {
    // 1. 加载识别库
    const reader = await createReader()
    if (currentId !== sessionId) {
      return
    }
    // 2. 打开摄像头；等待授权期间弹窗可能已关闭，此时立即释放
    failedText = t('scanCameraFailed')
    const media = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' } }
    })
    if (currentId !== sessionId) {
      stopStream(media)
      return
    }
    stream = media
    // 3. 连续识别，直到识别成功或停止
    const controls = await reader.decodeFromStream(media, videoRef.value, (result) => {
      if (result && currentId === sessionId) {
        handleResult(result.getText())
      }
    })
    if (currentId !== sessionId) {
      controls.stop()
      return
    }
    scanControls = controls
    cameraLoading.value = false
  } catch (error) {
    if (currentId === sessionId) {
      stopScan()
      const errorKey = CAMERA_ERRORS[(error as Error)?.name]
      cameraError.value = errorKey ? t(errorKey) : failedText
    }
  }
}

/** 切换识别方式 */
async function handleModeChange() {
  imageError.value = ''
  if (mode.value !== 'camera') {
    stopScan()
    return
  }
  await nextTick()
  await startCamera()
}

/** 改用图片识别 */
function handleUseImage() {
  mode.value = 'image'
  handleModeChange()
}

/** 打开时恢复初始状态，关闭时释放摄像头 */
watch(
  dialogVisible,
  (visible) => {
    stopScan()
    if (visible) {
      mode.value = 'image'
      imageError.value = ''
      cameraError.value = ''
    }
  },
  { immediate: true }
)

/** 页面被缓存时关闭弹窗，避免摄像头继续工作 */
onDeactivated(() => {
  dialogVisible.value = false
})

/** 组件卸载时释放摄像头 */
onBeforeUnmount(stopScan)
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="title || t('scanTitle')"
    width="min(480px, calc(100vw - 32px))"
    :fullscreen="false"
    append-to-body
  >
    <ElRadioGroup
      v-model="mode"
      class="mb-16px"
      :aria-label="t('scanMode')"
      @change="handleModeChange"
    >
      <ElRadioButton v-for="item in SCAN_MODES" :key="item.value" :value="item.value">
        {{ t(item.label) }}
      </ElRadioButton>
    </ElRadioGroup>

    <!-- 图片识别 -->
    <div v-if="mode === 'image'" v-loading="imageLoading">
      <button
        type="button"
        class="w-full flex flex-col cursor-pointer items-center gap-8px border border-[var(--el-border-color)] rounded-6px border-dashed bg-transparent px-16px py-40px text-[var(--el-text-color-regular)] hover:border-[var(--el-color-primary)]"
        :disabled="imageLoading"
        @click="openFilePicker(imageInputRef)"
      >
        <Icon icon="ep:picture" :size="32" />
        <span class="text-14px">{{ t('scanImageSelect') }}</span>
        <span class="text-12px text-[var(--el-text-color-secondary)]">
          {{ t('scanImageTip') }}
        </span>
      </button>
      <input
        ref="imageInputRef"
        type="file"
        accept="image/*"
        class="hidden"
        :aria-label="t('scanImageSelect')"
        @change="handleImage"
      />
      <ElAlert
        v-if="imageError"
        :title="imageError"
        type="warning"
        :closable="false"
        class="!mt-12px"
      />
    </div>

    <!-- 摄像头扫码 -->
    <template v-else>
      <div v-if="cameraError" class="flex flex-col items-center gap-12px py-24px text-center">
        <Icon icon="ep:warning" :size="32" class="text-[var(--el-color-warning)]" />
        <span class="text-14px">{{ cameraError }}</span>
        <div>
          <ElButton @click="startCamera">{{ t('retry') }}</ElButton>
          <ElButton type="primary" @click="handleUseImage">{{ t('scanUseImage') }}</ElButton>
        </div>
      </div>
      <div v-else v-loading="cameraLoading">
        <video
          ref="videoRef"
          class="block aspect-[4/3] w-full rounded-6px bg-black object-cover"
          muted
          playsinline
        ></video>
        <p class="mb-0 mt-8px text-center text-13px text-[var(--el-text-color-secondary)]">
          {{ t('scanCameraTip') }}
        </p>
      </div>
    </template>
  </Dialog>
</template>
