<!-- 切屏监测：离开页面时通知累计次数，返回时提醒，达到上限后通知页面自动提交；只在填写时渲染 -->
<script lang="ts" setup>
import { useEventListener } from '@vueuse/core'
import { consumeSwitchScreenExemption, useSurveyText } from '@/views/survey/utils'

defineOptions({ name: 'SurveySwitchScreenBar' })

const props = defineProps<{
  busy?: boolean // 是否提交或暂存中，此时达到上限需等处理完再通知
  count: number // 已累计的切屏次数
  limit?: number | null // 切屏上限，空表示只记录与提醒
}>()

const emit = defineEmits<{
  exceed: [] // 切屏次数达到上限
  leave: [] // 离开页面
}>()

const t = useSurveyText()
const message = useMessage()

const exceeded = computed(() => !!props.limit && props.count >= props.limit)
const limitText = computed(() =>
  props.limit ? t('switchScreenLimit', { limit: props.limit }) : ''
)

let notified = false // 本次达到上限是否已通知，避免提交失败后重复提交
let unloading = false // 是否正在刷新或关闭页面，此时不计入切屏
let exempted = false // 本次离开是否为拍照或选择文件，不计入切屏

/** 达到上限时通知一次 */
function checkExceeded() {
  if (!exceeded.value) {
    // 更换版本后上限可能提高，达到时需再次通知
    notified = false
    return
  }
  if (!notified && !props.busy) {
    notified = true
    emit('exceed')
  }
}

/** 返回页面后提醒；已达到上限但还停留在填写页时，再次尝试提交 */
function handleReturn() {
  if (exceeded.value) {
    notified = false
    checkExceeded()
    return
  }
  message.notifyWarning(t('switchScreenNotice', { count: props.count, limit: limitText.value }))
}

useEventListener(document, 'visibilitychange', () => {
  if (unloading) {
    return
  }
  if (document.hidden) {
    exempted = consumeSwitchScreenExemption()
    if (!exempted) {
      emit('leave')
    }
  } else if (exempted) {
    exempted = false
  } else {
    handleReturn()
  }
})
useEventListener(window, 'pagehide', () => {
  unloading = true
})
useEventListener(window, 'pageshow', () => {
  unloading = false
})

watch([exceeded, () => props.busy], checkExceeded)

/** 初始化；恢复的草稿可能已经达到上限 */
onMounted(checkExceeded)
</script>

<template>
  <div
    class="mx-auto box-border max-w-800px flex flex-wrap items-center gap-x-12px gap-y-4px border-0 border-b border-[var(--survey-border)] border-solid bg-[var(--survey-surface)] px-16px py-8px text-13px print:hidden"
    :class="count > 0 ? 'text-[var(--el-color-danger)]' : 'text-[var(--survey-text)]'"
    role="status"
  >
    <Icon icon="ep:warning" :size="16" />
    <template v-if="exceeded">
      <span class="flex-1">{{ t('switchScreenExceeded', { limit: limit ?? 0 }) }}</span>
      <ElButton link type="danger" :loading="busy" @click="emit('exceed')">{{
        t('submitNow')
      }}</ElButton>
    </template>
    <span v-else class="flex-1">
      {{ t('switchScreenTip', { count, limit: limitText }) }}
    </span>
  </div>
</template>
