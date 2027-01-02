<!-- 预约时段：先选日期，再选时段；可选时段来自名额配置 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import dayjs from 'dayjs'

import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import {
  asMap,
  buildSlotItemKey,
  getIntProp,
  getProp,
  isBookingDate,
  isBookingSlot,
  splitSlotItemKey,
  toText
} from '../schema'
import { getQuota, getSlotTip, isSlotUnavailable, useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'

defineOptions({ name: 'SurveyBooking' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const t = useSurveyText()
const context = useRenderContext()

const activeDate = ref('') // 当前查看的日期

const weekdays = computed(() => t('weekdays').split(',')) // 从周日开始
const answerDate = computed(() => toText(asMap(modelValue.value).date))
const answerSlot = computed(() => toText(asMap(modelValue.value).slot))
const invalid = computed(() => (props.errors?.length ?? 0) > 0)
const emptyText = computed(() =>
  context.mode.value === 'structure' ? '可预约时段在「设置」的名额与预约中查看' : t('bookingEmpty')
)

/** 日期 → 时段，均按先后排序；已选但名额配置中没有的时段也保留 */
const slotMap = computed(() => {
  const itemKeys = [...context.quotaMap.value.values()]
    .filter((item) => item.questionKey === props.question.key)
    .map((item) => item.itemKey)
  if (answerDate.value && answerSlot.value) {
    itemKeys.push(buildSlotItemKey(answerDate.value, answerSlot.value))
  }
  const map = new Map<string, string[]>()
  for (const itemKey of [...new Set(itemKeys)].sort()) {
    const parts = splitSlotItemKey(itemKey)
    if (parts) {
      const [date, slot] = parts
      map.set(date, [...(map.get(date) ?? []), slot])
    }
  }
  return map
})
const dates = computed(() => [...slotMap.value.keys()])
const slots = computed(() => slotMap.value.get(activeDate.value) ?? [])
const answerText = computed(() =>
  answerDate.value && answerSlot.value
    ? `${formatDate(answerDate.value)} ${formatSlot(answerSlot.value)}`
    : ''
)

/** 格式化日期 */
function formatDate(date: string): string {
  if (!isBookingDate(date)) {
    return date
  }
  const day = dayjs(`${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}`)
  return `${day.format('YYYY-MM-DD')} ${weekdays.value[day.day()]}`
}

/** 格式化时段 */
function formatSlot(slot: string): string {
  return isBookingSlot(slot)
    ? `${slot.slice(0, 2)}:${slot.slice(2, 4)}-${slot.slice(5, 7)}:${slot.slice(7)}`
    : slot
}

/** 预览时名额未经服务端计算，按题目的截止规则在本地判断 */
function isExpiredInPreview(date: string, slot: string): boolean {
  if (context.mode.value !== 'preview') {
    return false
  }
  const start = dayjs(
    `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)} ${slot.slice(0, 2)}:${slot.slice(2, 4)}`
  )
  const minutes = Math.max(0, getIntProp(props.question, 'closeBeforeMinutes', 0))
  return start.subtract(minutes, 'minute').valueOf() <= context.serverTime.value
}

/** 时段是否已选 */
function isSelected(date: string, slot: string): boolean {
  return answerDate.value === date && answerSlot.value === slot
}

/** 时段是否不可选；已选的时段始终可以取消 */
function isDisabled(date: string, slot: string): boolean {
  if (props.disabled || isSelected(date, slot)) {
    return !!props.disabled
  }
  return (
    isExpiredInPreview(date, slot) ||
    isSlotUnavailable(context, props.question, buildSlotItemKey(date, slot))
  )
}

/** 获取时段提示 */
function getTip(date: string, slot: string): string {
  if (isExpiredInPreview(date, slot)) {
    return t('slotExpired')
  }
  const itemKey = buildSlotItemKey(date, slot)
  const quota = getQuota(context, props.question, itemKey)
  if (quota && getProp(props.question, 'showRemain') === false && !quota.full && !quota.expired) {
    return ''
  }
  return getSlotTip(context, props.question, itemKey)
}

/** 日期下是否已没有可选时段 */
function isDateFull(date: string): boolean {
  return (slotMap.value.get(date) ?? []).every(
    (slot) => !isSelected(date, slot) && isDisabled(date, slot)
  )
}

/** 选择时段，再次点击取消 */
function handleSelect(slot: string) {
  modelValue.value = isSelected(activeDate.value, slot)
    ? undefined
    : { date: activeDate.value, slot }
}

/** 默认展示已选日期，其次为首个有余量的日期 */
watch(
  [dates, answerDate],
  () => {
    if (dates.value.includes(activeDate.value)) {
      return
    }
    activeDate.value =
      answerDate.value || dates.value.find((date) => !isDateFull(date)) || dates.value[0] || ''
  },
  { immediate: true }
)
</script>

<template>
  <AnswerText v-if="readonly" :text="answerText" />
  <div v-else-if="dates.length === 0" class="survey-booking__empty">{{ emptyText }}</div>
  <div v-else class="survey-booking">
    <div class="survey-booking__dates" role="group" :aria-label="t('bookingDate')">
      <button
        v-for="date in dates"
        :key="date"
        type="button"
        class="survey-booking__date"
        :class="{ 'is-active': date === activeDate, 'is-full': isDateFull(date) }"
        :aria-pressed="date === activeDate"
        @click="activeDate = date"
      >
        {{ formatDate(date) }}
      </button>
    </div>
    <div class="survey-booking__slots" role="group" :aria-label="t('bookingSlot')">
      <button
        v-for="(slot, index) in slots"
        :key="slot"
        type="button"
        class="survey-booking__slot"
        :class="{ 'is-active': isSelected(activeDate, slot) }"
        :aria-pressed="isSelected(activeDate, slot)"
        :aria-invalid="(invalid && index === 0) || undefined"
        :disabled="isDisabled(activeDate, slot)"
        @click="handleSelect(slot)"
      >
        <span>{{ formatSlot(slot) }}</span>
        <span v-if="getTip(activeDate, slot)" class="survey-booking__tip">
          {{ getTip(activeDate, slot) }}
        </span>
      </button>
    </div>
    <div v-if="answerText" class="survey-booking__answer" aria-live="polite">
      {{ t('selectedText', { text: answerText }) }}
    </div>
  </div>
</template>

<style lang="scss" scoped>
.survey-booking {
  &__empty,
  &__answer {
    margin-top: 8px;
    font-size: 13px;
    color: var(--survey-text-secondary);
  }

  &__dates {
    display: flex;
    margin-bottom: 12px;
    overflow-x: auto;
    border-bottom: 1px solid var(--survey-border);
    gap: 16px;
  }

  &__date {
    min-height: 44px;
    padding: 0 2px;
    font-size: 14px;
    color: var(--survey-text);
    white-space: nowrap;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-bottom: 2px solid transparent;

    &.is-full {
      color: var(--survey-text-secondary);
    }

    &.is-active {
      color: var(--survey-primary);
      border-bottom-color: var(--survey-primary);
    }
  }

  &__slots {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
    gap: 8px;
  }

  &__slot {
    display: flex;
    min-height: 52px;
    padding: 6px 8px;
    font-size: 14px;
    font-variant-numeric: tabular-nums;
    color: var(--survey-text);
    cursor: pointer;
    background: transparent;
    border: 1px solid var(--survey-border);
    border-radius: 6px;
    flex-direction: column;
    align-items: center;
    justify-content: center;

    &.is-active {
      color: var(--survey-on-primary);
      background: var(--survey-primary);
      border-color: var(--survey-primary);

      .survey-booking__tip {
        color: inherit;
      }
    }

    &:disabled:not(.is-active) {
      cursor: not-allowed;
      opacity: 0.5;
    }

    &:focus-visible {
      outline: 2px solid var(--survey-primary);
      outline-offset: 1px;
    }
  }

  &__tip {
    font-size: 12px;
    color: var(--survey-text-secondary);
  }
}
</style>
