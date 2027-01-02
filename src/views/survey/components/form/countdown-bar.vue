<!-- 答题限时倒计时：吸附在填写页顶部，时间到后通知页面自动提交 -->
<script lang="ts" setup>
import { useIntervalFn } from '@vueuse/core'

import { formatCountdown } from '@/views/survey/utils'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

defineOptions({ name: 'SurveyCountdownBar' })

const props = defineProps<{
  busy?: boolean // 是否提交或暂存中，此时时间到需等处理完再通知
  getDuration: () => number // 获取累计作答秒数
  limit: number // 答题限时，单位分钟
}>()

const emit = defineEmits<{ timeout: [] }>()

const WARNING_SECONDS = 60 // 剩余时间不超过该秒数时醒目提示

const t = useSurveyText()

const remaining = ref(getRemaining()) // 剩余秒数
const warning = computed(() => remaining.value <= WARNING_SECONDS)

let notified = false // 本次时间到是否已通知，避免重复提交

/** 获取剩余秒数 */
function getRemaining(): number {
  return Math.max(0, props.limit * 60 - props.getDuration())
}

/** 刷新剩余时间，时间到时通知一次 */
function refresh() {
  remaining.value = getRemaining()
  if (remaining.value > 0) {
    // 更换版本后限时可能延长，时间到时需再次通知
    notified = false
    return
  }
  if (!notified && !props.busy) {
    notified = true
    emit('timeout')
  }
}

useIntervalFn(refresh, 1000)

/** 初始化；恢复的草稿可能已经超时 */
onMounted(refresh)
</script>

<template>
  <div
    class="sticky top-0 z-10 box-border min-h-40px flex items-center justify-center gap-8px border-0 border-b border-solid px-16px py-8px text-14px leading-24px print:hidden"
    :class="
      warning
        ? 'border-[var(--el-color-danger-light-7)] bg-[var(--el-color-danger-light-9)] text-[var(--el-color-danger)]'
        : 'border-[var(--survey-border)] bg-[var(--survey-surface)] text-[var(--survey-text)]'
    "
    role="timer"
  >
    <Icon icon="ep:timer" :size="16" />
    <template v-if="remaining > 0">
      <span>{{ t('remainingTime') }}</span>
      <span class="text-16px font-600 tabular-nums">{{ formatCountdown(remaining) }}</span>
    </template>
    <template v-else>
      <span>{{ t('timeUp') }}</span>
      <ElButton link type="danger" :loading="busy" @click="emit('timeout')">{{
        t('submitNow')
      }}</ElButton>
    </template>
  </div>
</template>
