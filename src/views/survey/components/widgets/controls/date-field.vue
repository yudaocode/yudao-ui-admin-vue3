<!-- 日期或时间输入：窄屏用浏览器原生控件，宽屏用组件库的选择器 -->
<script lang="ts" setup>
import dayjs from 'dayjs'

import { padSurveyTime, toText } from '../../schema'
import { useRenderContext } from '../context'

defineOptions({ name: 'SurveyDateField' })

const props = defineProps<{
  disabled?: boolean // 是否禁用
  invalid?: boolean // 是否标记为错误
  label?: string // 无障碍标签
  max?: string // 最大值，与答案同格式
  min?: string // 最小值，与答案同格式
  placeholder?: string // 占位提示
  type: 'date' | 'time' // 输入类型
}>()

const modelValue = defineModel<any>() // YYYY-MM-DD 或 HH:mm，清空时为 undefined

const POPPER_OPTIONS = { strategy: 'fixed' as const } // 避免在可横向滚动的矩阵中被裁切

const { compact } = useRenderContext()

const text = computed(() => toText(modelValue.value))
const isTime = computed(() => props.type === 'time')
const hint = computed(() => props.placeholder || (isTime.value ? '请选择时间' : '请选择日期'))

/** 更新值，空值统一为 undefined */
function handleChange(value: unknown) {
  modelValue.value = toText(value) || undefined
}

/** 日期是否超出范围 */
function isDateDisabled(date: Date): boolean {
  const day = dayjs(date).format('YYYY-MM-DD')
  return (!!props.min && day < props.min) || (!!props.max && day > props.max)
}

/** 生成连续数字 */
function range(start: number, end: number): number[] {
  return Array.from({ length: Math.max(0, end - start) }, (_, index) => start + index)
}

/** 不可选的小时 */
function getDisabledHours(): number[] {
  const min = props.min ? Number(props.min.slice(0, 2)) : 0
  const max = props.max ? Number(props.max.slice(0, 2)) : 23
  return [...range(0, min), ...range(max + 1, 24)]
}

/** 不可选的分钟 */
function getDisabledMinutes(hour: number): number[] {
  return range(0, 60).filter((minute) => {
    const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`
    return (
      (!!props.min && time < padSurveyTime(props.min)) ||
      (!!props.max && time > padSurveyTime(props.max))
    )
  })
}
</script>

<template>
  <input
    v-if="compact"
    class="date-field"
    :type="type"
    :value="text"
    :min="min || undefined"
    :max="max || undefined"
    :disabled="disabled"
    :aria-label="label || hint"
    :aria-invalid="invalid || undefined"
    @change="handleChange(($event.target as HTMLInputElement).value)"
  />
  <ElTimePicker
    v-else-if="isTime"
    class="!w-240px"
    :model-value="text || undefined"
    format="HH:mm"
    value-format="HH:mm"
    :disabled="disabled"
    :placeholder="hint"
    :aria-label="label || hint"
    :aria-invalid="invalid || undefined"
    :disabled-hours="getDisabledHours"
    :disabled-minutes="getDisabledMinutes"
    :teleported="false"
    :popper-options="POPPER_OPTIONS"
    @update:model-value="handleChange"
  />
  <ElDatePicker
    v-else
    class="!w-240px !max-w-full"
    :model-value="text || undefined"
    type="date"
    value-format="YYYY-MM-DD"
    :disabled="disabled"
    :placeholder="hint"
    :aria-label="label || hint"
    :aria-invalid="invalid || undefined"
    :disabled-date="isDateDisabled"
    :teleported="false"
    :popper-options="POPPER_OPTIONS"
    @update:model-value="handleChange"
  />
</template>

<style lang="scss" scoped>
.date-field {
  width: 100%;
  height: 44px;
  min-width: 0;
  padding: 0 12px;
  font-size: 16px;
  color: var(--survey-text);
  background: transparent;
  border: 1px solid var(--survey-border);
  border-radius: 6px;
  box-sizing: border-box;

  &:focus-visible {
    border-color: var(--survey-primary);
    outline: none;
  }
}
</style>
