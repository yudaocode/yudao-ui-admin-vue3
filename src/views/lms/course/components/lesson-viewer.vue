<!-- 课时内容查看器：视频、音频、PDF、图文、外链与作业要求 -->
<script lang="ts" setup>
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
    startPosition?: number // 起播秒数
    reachedPosition?: number // 最远观看到的秒数，禁止拖动时只能在此范围内跳转
    autoplay?: boolean // 是否自动播放，由自动连播进入时开启
  }>(),
  {
    url: undefined,
    content: undefined,
    allowDrag: true,
    allowSpeed: true,
    startPosition: 0,
    reachedPosition: 0,
    autoplay: false
  }
)
const emit = defineEmits<{
  play: [seconds: number, watchedSeconds: number] // 正常播放到的秒数，以及本次新增的观看秒数
  pause: []
  ended: []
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

/** 切换媒体时清除错误状态 */
watch(
  () => props.url,
  () => (mediaError.value = false)
)

/** 页面被缓存时，暂停播放 */
onDeactivated(() => {
  mediaRef.value?.pause()
})

/** 组件卸载前，暂停播放 */
onBeforeUnmount(() => {
  mediaRef.value?.pause()
})
</script>

<template>
  <div>
    <template v-if="isMedia">
      <ElResult v-if="!url || mediaError" icon="error" title="媒体加载失败，请刷新后重试" />
      <component
        :is="type === LmsLessonTypeEnum.VIDEO ? 'video' : 'audio'"
        v-else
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
        @ratechange="handleRateChange"
        @seeking="handleSeeking"
        @timeupdate="handleTimeUpdate"
      />
    </template>
    <FilePreview
      v-else-if="type === LmsLessonTypeEnum.PDF && url"
      :file-name="`${name}.pdf`"
      :url="url"
      file-type="pdf"
      height="620px"
    />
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
