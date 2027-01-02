<!-- 日期或时间输入：窄屏用浏览器原生控件，宽屏用组件库的选择器；浏览器没有年份控件，始终用组件库的 -->
<script lang="ts" setup>
import type { DatePickerType } from 'element-plus'

import dayjs from 'dayjs'

import { SurveyDateGranularityEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { compareSurveyDate, getDateFormat, padSurveyTime, toText } from '../../schema'
import { useRenderContext } from '../context'

defineOptions({ name: 'SurveyDateField' })

const props = defineProps<{
  disabled?: boolean // 是否禁用
  granularity?: string // 日期的填写粒度，参见 SurveyDateGranularityEnum 枚举；缺省为年月日
  invalid?: boolean // 是否标记为错误
  label?: string // 无障碍标签
  max?: string // 最大值，与答案同格式，日期也可以只精确到日
  min?: string // 最小值，与答案同格式，日期也可以只精确到日
  placeholder?: string // 占位提示
  type: 'date' | 'time' // 输入类型
}>()

const modelValue = defineModel<any>() // 日期格式由填写粒度决定，时间为 HH:mm，清空时为 undefined

const POPPER_OPTIONS = { strategy: 'fixed' as const } // 避免在可横向滚动的矩阵中被裁切

const t = useSurveyText()
const { compact } = useRenderContext()

const text = computed(() => toText(modelValue.value))
const isTime = computed(() => props.type === 'time')
const granularity = computed(() => props.granularity ?? SurveyDateGranularityEnum.DATE)
const isYear = computed(() => !isTime.value && granularity.value === SurveyDateGranularityEnum.YEAR)
const isDateTime = computed(
  () => !isTime.value && granularity.value === SurveyDateGranularityEnum.DATETIME
)
const dateFormat = computed(() => getDateFormat(granularity.value))
const nativeType = computed(() => {
  if (isTime.value) {
    return 'time'
  }
  return isDateTime.value ? 'datetime-local' : granularity.value
}) // 浏览器原生控件的类型
const hint = computed(
  () => props.placeholder || (isTime.value ? t('timePlaceholder') : t('datePlaceholder'))
)

/** 更新值，空值统一为 undefined */
function handleChange(value: unknown) {
  modelValue.value = toText(value) || undefined
}

/** 转为原生控件的写法：年月日与时间用 T 分隔；年月只保留到月 */
function toNativeValue(value?: string, time = '00:00:00'): string | undefined {
  if (!value || isTime.value) {
    return value || undefined
  }
  if (isDateTime.value) {
    return value.length > 10 ? value.replace(' ', 'T') : `${value}T${time}`
  }
  return value.slice(0, dateFormat.value.length)
}

/** 更新原生控件的值；秒为 0 时浏览器会省略，需要补齐 */
function handleNativeChange(event: Event) {
  const { value } = event.target as HTMLInputElement
  if (!isDateTime.value || !value) {
    handleChange(value)
    return
  }
  const [date, time] = value.split('T')
  handleChange(`${date} ${padSurveyTime(time).slice(0, 8)}`)
}

/** 日期是否超出范围；选择年、月时，组件库按其中的每一天判断，全部超出才不可选 */
function isDateDisabled(date: Date): boolean {
  const day = dayjs(date).format('YYYY-MM-DD')
  return (
    (!!props.min && compareSurveyDate(day, props.min) < 0) ||
    (!!props.max && compareSurveyDate(day, props.max) > 0)
  )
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
    v-if="compact && !isYear"
    class="date-field"
    :type="nativeType"
    :value="text && toNativeValue(text)"
    :min="toNativeValue(min)"
    :max="toNativeValue(max, '23:59:59')"
    :step="isDateTime ? 1 : undefined"
    :disabled="disabled"
    :aria-label="label || hint"
    :aria-invalid="invalid || undefined"
    @change="handleNativeChange"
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
    :type="granularity as DatePickerType"
    :value-format="dateFormat"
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
