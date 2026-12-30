<!-- 题干多媒体：音频与视频；考场限制听力播放次数时，使用受控播放器 -->
<script lang="ts" setup>
import type { ExamQuestionMediaConfig } from '@/api/exam/question'

import { formatSeconds } from '@/utils/date'

defineOptions({ name: 'ExamQuestionMedia' })

const props = withDefaults(
  defineProps<{
    mediaConfig?: ExamQuestionMediaConfig // 多媒体配置
    playCount?: number // 听力音频已播放次数
    enforceLimit?: boolean // 是否按播放上限控制播放；只有考场开启
    disabled?: boolean // 是否禁止播放，例如考场已锁定
    onPlayAudio?: () => Promise<boolean> // 每轮播放开始前的回调，返回是否允许播放
  }>(),
  {
    mediaConfig: undefined,
    playCount: 0,
    enforceLimit: false,
    disabled: false,
    onPlayAudio: undefined
  }
)

const message = useMessage()

const audioRef = ref<HTMLAudioElement>()
const starting = ref(false) // 是否正在请求开始播放
const roundActive = ref(false) // 是否在一轮播放中；暂停后继续播放，仍属于同一轮
const playing = ref(false)
const loadFailed = ref(false) // 音频是否加载失败
const currentTime = ref(0) // 当前进度，单位：秒
const duration = ref(0) // 总时长，单位：秒

const playLimit = computed(() => props.mediaConfig?.audioPlayLimit ?? 0)
const limited = computed(() => props.enforceLimit && playLimit.value > 0)
const remainingCount = computed(() => Math.max(playLimit.value - props.playCount, 0))
const percentage = computed(() =>
  duration.value ? Math.min((currentTime.value / duration.value) * 100, 100) : 0
)
const playText = computed(() => {
  if (playing.value) {
    return '暂停'
  }
  if (roundActive.value) {
    return '继续播放'
  }
  return loadFailed.value ? '重新加载' : '播放'
})

/** 播放或暂停；每轮只在开始时扣减 1 次 */
async function handleTogglePlay() {
  const audio = audioRef.value
  if (!audio || starting.value) {
    return
  }
  if (playing.value) {
    audio.pause()
    return
  }
  if (!roundActive.value) {
    // 音频加载失败时，先重新加载，避免白白扣减次数
    if (loadFailed.value) {
      loadFailed.value = false
      audio.load()
      return
    }
    if (!(await startRound())) {
      return
    }
  }
  await playAudio()
}

/** 开始新的一轮：由服务端扣减次数，返回是否允许播放 */
async function startRound() {
  starting.value = true
  try {
    const allowed = props.onPlayAudio ? await props.onPlayAudio() : true
    // 等待期间，可能已切换试题
    if (!allowed || !audioRef.value) {
      return false
    }
    audioRef.value.currentTime = 0
    roundActive.value = true
    return true
  } finally {
    starting.value = false
  }
}

/** 播放音频；播放失败时保留本轮，可以继续播放，不再扣减次数 */
async function playAudio() {
  const audio = audioRef.value!
  // 播放中途加载失败：重新加载，并回到失败前的进度
  if (loadFailed.value) {
    const time = currentTime.value
    loadFailed.value = false
    audio.load()
    audio.currentTime = time
  }
  try {
    await audio.play()
  } catch (error) {
    // 播放前被暂停、切换试题时的中止，不需要提示
    if (!(error instanceof DOMException && error.name === 'AbortError')) {
      message.error('音频播放失败，请点击「继续播放」重试，不会重复扣减次数')
    }
  }
}

/** 开始播放；不在一轮播放中时立即暂停，避免通过键盘的媒体按键绕过次数限制 */
function handlePlay() {
  if (!roundActive.value) {
    audioRef.value?.pause()
    return
  }
  playing.value = true
}

/** 播放结束：结束本轮，再次播放时重新扣减 */
function handleEnded() {
  roundActive.value = false
  playing.value = false
  currentTime.value = 0
}

/** 音频加载失败 */
function handleError() {
  loadFailed.value = true
  playing.value = false
}

/** 更新播放进度 */
function handleTimeUpdate() {
  // 重新加载时进度会归零，此时保留失败前的进度
  if (roundActive.value && !loadFailed.value) {
    currentTime.value = audioRef.value?.currentTime ?? 0
  }
}

/** 更新总时长 */
function handleDurationChange() {
  const value = audioRef.value?.duration
  duration.value = value && Number.isFinite(value) ? value : 0
}

/** 锁定后暂停播放；解除锁定后可以继续本轮 */
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) {
      audioRef.value?.pause()
    }
  }
)
</script>

<template>
  <!-- 打印试卷时不展示 -->
  <div
    v-if="mediaConfig?.audioUrl || mediaConfig?.videoUrl"
    class="flex flex-col gap-10px text-14px print:hidden"
  >
    <!-- 考场限次：受控播放器 -->
    <div
      v-if="mediaConfig.audioUrl && limited"
      class="max-w-560px border border-[var(--el-border-color-lighter)] rounded-6px border-solid px-14px py-10px"
    >
      <div class="flex flex-wrap items-center gap-10px">
        <ElTag v-if="remainingCount > 0" disable-transitions>
          听力音频 · 剩余 {{ remainingCount }} / {{ playLimit }} 次
        </ElTag>
        <ElTag v-else disable-transitions type="danger">已达播放上限</ElTag>
        <span class="text-12px text-[var(--el-text-color-secondary)]">
          播放中切换试题或刷新页面，会结束本次播放
        </span>
      </div>
      <div class="mt-10px flex items-center gap-12px">
        <ElButton
          :disabled="disabled || (!roundActive && remainingCount === 0)"
          :loading="starting"
          size="small"
          type="primary"
          @click="handleTogglePlay"
        >
          {{ playText }}
        </ElButton>
        <ElProgress :percentage="percentage" :show-text="false" class="min-w-0 flex-1" />
        <span class="flex-none tabular-nums text-[var(--el-text-color-secondary)]">
          {{ formatSeconds(currentTime) }} / {{ duration ? formatSeconds(duration) : '--:--' }}
        </span>
      </div>
      <div v-if="loadFailed" class="mt-6px text-12px text-[var(--el-color-danger)]">
        音频加载失败，请检查网络后重试
      </div>
      <audio
        ref="audioRef"
        :src="mediaConfig.audioUrl"
        class="hidden"
        preload="metadata"
        @durationchange="handleDurationChange"
        @ended="handleEnded"
        @error="handleError"
        @pause="playing = false"
        @play="handlePlay"
        @timeupdate="handleTimeUpdate"
      ></audio>
    </div>
    <!-- 不限次：原生播放器 -->
    <div v-else-if="mediaConfig.audioUrl" class="flex flex-wrap items-center gap-10px">
      <audio
        :src="mediaConfig.audioUrl"
        class="h-40px max-w-440px w-full"
        controls
        controlslist="nodownload"
        preload="metadata"
      ></audio>
      <ElTag v-if="playLimit > 0" type="info">考场限播 {{ playLimit }} 次</ElTag>
    </div>
    <video
      v-if="mediaConfig.videoUrl"
      :src="mediaConfig.videoUrl"
      class="max-h-320px max-w-560px w-full rounded-6px bg-black"
      controls
      controlslist="nodownload"
      preload="metadata"
    ></video>
  </div>
</template>
