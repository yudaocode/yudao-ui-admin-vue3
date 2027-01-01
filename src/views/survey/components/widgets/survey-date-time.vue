<!-- 日期、时间与日期区间；手机端使用系统选择器 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'

import { asMap, getDateGranularity, getIntProp, getProp, toText } from '../schema'
import { useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import DateField from './controls/date-field.vue'

defineOptions({ name: 'SurveyDateTime' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const { compact, renderLabel } = useRenderContext()

const isRange = computed(() => props.question.type === SurveyQuestionTypeEnum.DATE_RANGE)
const type = computed(() => (props.question.type === SurveyQuestionTypeEnum.TIME ? 'time' : 'date'))
const granularity = computed(() => getDateGranularity(props.question))
const min = computed(() => toText(getProp(props.question, 'min')))
const max = computed(() => toText(getProp(props.question, 'max')))
const start = computed(() => toText(asMap(modelValue.value).start))
const end = computed(() => toText(asMap(modelValue.value).end))
const invalid = computed(() => (props.errors?.length ?? 0) > 0)
const title = computed(() => renderLabel(props.question.title))
const answerText = computed(() => {
  if (!isRange.value) {
    return toText(modelValue.value)
  }
  return start.value && end.value ? `${start.value} 至 ${end.value}` : ''
})
const spanTip = computed(() => {
  const maxSpanDays = isRange.value ? getIntProp(props.question, 'maxSpanDays', 0) : 0
  return maxSpanDays > 0 ? `最大跨度 ${maxSpanDays} 天` : ''
})
const rangeTip = computed(() => {
  if (min.value && max.value) {
    return `可选范围 ${min.value} 至 ${max.value}`
  }
  if (min.value) {
    return `不早于 ${min.value}`
  }
  return max.value ? `不晚于 ${max.value}` : ''
})
const limitTip = computed(() => [rangeTip.value, spanTip.value].filter(Boolean).join('，'))

/** 更新区间的一端 */
function handleRange(key: 'end' | 'start', value?: string) {
  const data = { start: start.value, end: end.value, [key]: value ?? '' }
  modelValue.value = data.start || data.end ? data : undefined
}
</script>

<template>
  <AnswerText v-if="readonly" :text="answerText" />
  <div v-else>
    <div v-if="isRange" class="flex items-center gap-8px" :class="{ 'flex-wrap': compact }">
      <DateField
        :model-value="start"
        type="date"
        :min="min"
        :max="end || max"
        :disabled="disabled"
        :invalid="invalid"
        :label="`${title}，开始日期`"
        placeholder="开始日期"
        @update:model-value="handleRange('start', $event)"
      />
      <span>至</span>
      <DateField
        :model-value="end"
        type="date"
        :min="start || min"
        :max="max"
        :disabled="disabled"
        :invalid="invalid"
        :label="`${title}，结束日期`"
        placeholder="结束日期"
        @update:model-value="handleRange('end', $event)"
      />
    </div>
    <DateField
      v-else
      v-model="modelValue"
      :type="type"
      :granularity="granularity"
      :min="min"
      :max="max"
      :disabled="disabled"
      :invalid="invalid"
      :label="title"
    />
    <div
      v-if="isRange && !!start !== !!end"
      class="mt-6px text-13px text-[var(--el-color-warning)]"
    >
      请同时选择开始日期和结束日期，只填一项不会保存
    </div>
    <div v-else-if="limitTip" class="mt-6px text-13px text-[var(--survey-text-secondary)]">
      {{ limitTip }}
    </div>
  </div>
</template>
