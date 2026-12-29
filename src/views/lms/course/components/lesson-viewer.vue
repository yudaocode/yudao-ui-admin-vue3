<!-- 课时内容查看器：视频、音频、PDF、图文、外链与作业要求 -->
<script lang="ts" setup>
import { useEventListener } from '@vueuse/core'

import { FilePreview } from '@/components/file-preview'
import { HTTP_URL_REGEX } from '@/utils'
import { LmsLessonTypeEnum } from '@/utils/constants'

defineOptions({ name: 'LmsLessonViewer' })

const props = withDefaults(
  defineProps<{
    name: string // 课时名称
    type: number // 课时类型
    url?: string // 访问地址
    content?: string // 图文正文或作业要求
    allowDrag?: boolean // 是否允许拖动进度
    allowSpeed?: boolean // 是否允许倍速播放
    startPosition?: number // 起播秒数；PDF 为上次阅读页码
    reachedPosition?: number // 最远观看到的秒数，禁止拖动时只能在此范围内跳转；PDF 为最远阅读页码
    autoplay?: boolean // 是否自动播放，由自动连播进入时开启
    watermarkText?: string // 动态水印文字，仅视频课时展示，为空时不展示
    singlePlay?: boolean // 是否同一浏览器多标签页互斥播放，仅挂载时读取
    enablePdfResume?: boolean // 是否展示 PDF 续读栏，记录阅读页码，仅学员学习页开启
  }>(),
  {
    url: undefined,
    content: undefined,
    allowDrag: true,
    allowSpeed: true,
    startPosition: 0,
    reachedPosition: 0,
    autoplay: false,
    watermarkText: '',
    singlePlay: false,
    enablePdfResume: false
  }
)
const emit = defineEmits<{
  play: [seconds: number, watchedSeconds: number] // 正常播放到的秒数，以及本次新增的观看秒数
  pause: []
  ended: []
  'pdf-page': [page: number] // PDF 阅读页码变更
}>()

const message = useMessage()

const MAX_SPEED = 2 // 允许倍速时的最高倍速

const mediaRef = ref<HTMLMediaElement>()
const mediaError = ref(false)
const isMedia = computed(
  () => props.type === LmsLessonTypeEnum.VIDEO || props.type === LmsLessonTypeEnum.AUDIO
)
const safeLinkUrl = computed(() => (props.url && HTTP_URL_REGEX.test(props.url) ? props.url : '')) // 外链地址，仅放行 http、https 协议
let currentSeconds = 0 // 最近一次正常播放到的秒数
let reachedSeconds = 0 // 本次允许跳转到的最远秒数

/** 媒体可播放时，跳转到续播位置 */
function handleLoadedMetadata() {
  const media = mediaRef.value
  if (!media) {
    return
  }
  reachedSeconds = Math.max(props.reachedPosition, 0)
  let start = props.allowDrag ? props.startPosition : Math.min(props.startPosition, reachedSeconds)
  // 已播放到结尾的，从头开始
  if (Number.isFinite(media.duration) && start >= media.duration - 1) {
    start = 0
  }
  currentSeconds = start
  if (start > 0) {
    media.currentTime = start
  }
  // 浏览器可能拦截自动播放，此时由用户手动播放
  if (props.autoplay) {
    media.play().catch(() => undefined)
  }
}

/** 播放进度变化，仅上报正常播放经过的位置 */
function handleTimeUpdate() {
  const media = mediaRef.value
  if (!media || media.seeking || media.paused) {
    return
  }
  const watchedSeconds = Math.max(media.currentTime - currentSeconds, 0)
  currentSeconds = media.currentTime
  reachedSeconds = Math.max(reachedSeconds, currentSeconds)
  emit('play', currentSeconds, watchedSeconds)
}

/** 跳转播放位置；禁止拖动时，跳转到未观看位置则退回 */
function handleSeeking() {
  const media = mediaRef.value
  if (!media) {
    return
  }
  if (props.allowDrag || media.currentTime <= reachedSeconds + 1) {
    // 从新位置重新计时，跳过的部分不计入观看时长
    currentSeconds = media.currentTime
    return
  }
  media.currentTime = currentSeconds
  message.warning('本课程不允许拖动到未观看的位置')
}

/** 限制播放倍速 */
function handleRateChange() {
  const media = mediaRef.value
  if (!media) {
    return
  }
  const maxSpeed = props.allowSpeed ? MAX_SPEED : 1
  if (media.playbackRate > maxSpeed) {
    media.playbackRate = maxSpeed
    message.warning(props.allowSpeed ? `最高支持 ${MAX_SPEED} 倍速` : '本课程不允许倍速播放')
  }
}

// ========== 动态水印 ==========

const watermarkTop = ref('28%') // 水印距视频顶部的位置

/** 水印每飘过一轮，随机调整高度，避免被固定区域裁剪 */
function handleWatermarkIteration() {
  watermarkTop.value = `${15 + Math.round(Math.random() * 60)}%`
}

// ========== PDF 续读 ==========

const pdfPage = ref<number | undefined>(Math.max(props.startPosition, 1)) // 当前阅读页码，输入框清空时为空
const pdfPageSaved = ref(false) // 本次是否已记录过页码

/** 修改阅读页码，通知父组件保存 */
function handlePdfPageChange(page?: number) {
  pdfPage.value = Math.max(page ?? 1, 1)
  pdfPageSaved.value = true
  emit('pdf-page', pdfPage.value)
}

// ========== 多标签页互斥播放 ==========

/** 播放广播内容 */
interface PlayMutexMessage {
  id: string // 发起播放的播放器实例编号
  ts: number // 播放时间戳，保证每次写入 localStorage 的值不同
}

const MUTEX_KEY = 'lms-lesson-play-mutex' // 广播通道名称，也是降级使用的 localStorage 键

const instanceId = `${Date.now()}-${Math.random().toString(36).slice(2)}` // 当前播放器实例编号
const mutexPausedByOther = ref(false) // 是否因其他标签页播放而被暂停
let channel: BroadcastChannel | undefined

/** 开始播放时，通知其他标签页暂停 */
function handleMediaPlay() {
  mutexPausedByOther.value = false
  if (!props.singlePlay) {
    return
  }
  const data: PlayMutexMessage = { id: instanceId, ts: Date.now() }
  channel?.postMessage(data)
  localStorage.setItem(MUTEX_KEY, JSON.stringify(data))
}

/** 其他标签页开始播放时，暂停当前播放；两个通道可能各收到一次，已暂停时忽略 */
function handleOtherPlay(data?: PlayMutexMessage) {
  const media = mediaRef.value
  if (!data || data.id === instanceId || !media || media.paused || media.ended) {
    return
  }
  media.pause()
  mutexPausedByOther.value = true
  message.warning('检测到您在其他标签页正在学习，已自动暂停当前播放')
}

/** 不支持 BroadcastChannel 的浏览器，通过 localStorage 变更事件接收广播 */
useEventListener(window, 'storage', (event: StorageEvent) => {
  if (!props.singlePlay || event.key !== MUTEX_KEY || !event.newValue) {
    return
  }
  let data: PlayMutexMessage
  try {
    data = JSON.parse(event.newValue) as PlayMutexMessage
  } catch {
    // 忽略非法内容
    return
  }
  handleOtherPlay(data)
})

/** 切换媒体时清除错误状态与互斥提示 */
watch(
  () => props.url,
  () => {
    mediaError.value = false
    mutexPausedByOther.value = false
  }
)

/** 开启互斥播放时，监听广播通道 */
onMounted(() => {
  if (!props.singlePlay || typeof BroadcastChannel === 'undefined') {
    return
  }
  channel = new BroadcastChannel(MUTEX_KEY)
  channel.onmessage = (event: MessageEvent<PlayMutexMessage>) => handleOtherPlay(event.data)
})

/** 页面被缓存时，暂停播放 */
onDeactivated(() => {
  mediaRef.value?.pause()
})

/** 组件卸载前，暂停播放并关闭广播通道 */
onBeforeUnmount(() => {
  mediaRef.value?.pause()
  channel?.close()
})
</script>

<template>
  <div>
    <template v-if="isMedia">
      <ElAlert
        v-if="mutexPausedByOther"
        class="mb-8px"
        data-testid="lms-lesson-mutex-alert"
        show-icon
        title="检测到您在其他标签页正在学习课程，已自动暂停当前播放"
        type="warning"
        @close="mutexPausedByOther = false"
      />
      <ElResult v-if="!url || mediaError" icon="error" title="媒体加载失败，请刷新后重试" />
      <div v-else class="relative overflow-hidden">
        <component
          :is="type === LmsLessonTypeEnum.VIDEO ? 'video' : 'audio'"
          ref="mediaRef"
          :key="url"
          :class="type === LmsLessonTypeEnum.VIDEO ? 'max-h-560px bg-black' : 'my-40px'"
          :controlslist="allowSpeed ? 'nodownload' : 'nodownload noplaybackrate'"
          :src="url"
          class="block w-full"
          controls
          preload="metadata"
          @ended="emit('ended')"
          @error="mediaError = true"
          @loadedmetadata="handleLoadedMetadata"
          @pause="emit('pause')"
          @play="handleMediaPlay"
          @ratechange="handleRateChange"
          @seeking="handleSeeking"
          @timeupdate="handleTimeUpdate"
        />
        <!-- 动态水印：仅视频展示，避开底部播放控制条，不拦截点击 -->
        <div
          v-if="type === LmsLessonTypeEnum.VIDEO && watermarkText"
          class="pointer-events-none absolute inset-x-0 bottom-56px top-0 select-none overflow-hidden"
        >
          <span
            :style="{ top: watermarkTop }"
            class="lesson-watermark"
            data-testid="lms-lesson-watermark"
            @animationiteration="handleWatermarkIteration"
          >
            {{ watermarkText }}
          </span>
        </div>
      </div>
    </template>
    <template v-else-if="type === LmsLessonTypeEnum.PDF && url">
      <!-- PDF 续读栏：记录阅读页码，下次进入时提示续读 -->
      <div
        v-if="enablePdfResume"
        class="mb-8px flex flex-wrap items-center justify-between gap-8px rounded-4px bg-[var(--el-fill-color-light)] px-12px py-8px text-13px"
        data-testid="lms-pdf-resume-bar"
      >
        <div class="flex items-center gap-8px text-[var(--el-text-color-secondary)]">
          <Icon icon="ep:reading" />
          <template v-if="startPosition > 0">
            <ElTag data-testid="lms-pdf-last-page-tag" size="small" type="success">
              上次读至第 {{ startPosition }} 页
            </ElTag>
            <span v-if="reachedPosition > 0">最远读至第 {{ reachedPosition }} 页</span>
          </template>
          <span v-else>记录当前页码，下次自动续读</span>
        </div>
        <div class="flex items-center gap-8px">
          <ElButton
            :disabled="!pdfPage || pdfPage <= 1"
            size="small"
            @click="handlePdfPageChange((pdfPage ?? 1) - 1)"
          >
            上一页
          </ElButton>
          <ElInputNumber
            v-model="pdfPage"
            :controls="false"
            :min="1"
            :precision="0"
            class="!w-80px"
            data-testid="lms-pdf-page-input"
            size="small"
            @change="handlePdfPageChange"
          />
          <ElButton size="small" @click="handlePdfPageChange((pdfPage ?? 0) + 1)">下一页</ElButton>
          <span v-if="pdfPageSaved" class="text-12px text-[var(--el-color-success)]">
            第 {{ pdfPage }} 页已自动保存
          </span>
        </div>
      </div>
      <FilePreview :file-name="`${name}.pdf`" :url="url" file-type="pdf" height="620px" />
    </template>
    <template v-else-if="type === LmsLessonTypeEnum.LINK">
      <div v-if="safeLinkUrl" class="py-60px text-center">
        <ElLink :href="safeLinkUrl" rel="noopener noreferrer" target="_blank" type="primary">
          <Icon class="mr-5px" icon="ep:link" />
          打开学习链接
        </ElLink>
        <p class="mt-10px break-all text-13px text-[var(--el-text-color-secondary)]">
          {{ safeLinkUrl }}
        </p>
      </div>
      <ElEmpty v-else description="暂无内容" />
    </template>
    <div v-else-if="content" v-dompurify-html="content" class="break-words leading-28px"></div>
    <ElEmpty v-else description="暂无内容" />
  </div>
</template>

<style scoped>
/* 视频水印：半透明白字加暗色阴影，深浅画面都可辨认；从右向左循环飘过 */
.lesson-watermark {
  position: absolute;
  font-size: 14px;
  color: rgb(255 255 255 / 55%);
  text-shadow: 0 1px 3px rgb(0 0 0 / 65%);
  white-space: nowrap;
  animation: lesson-watermark-marquee 14s linear infinite;
}

@keyframes lesson-watermark-marquee {
  from {
    left: 100%;
    transform: translateX(0);
  }

  to {
    left: 0;
    transform: translateX(-100%);
  }
}
</style>
