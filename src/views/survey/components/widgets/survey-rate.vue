<!-- 打分题：星级、量表、NPS、滑块 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'

import { getNumberRule, getProp, toText } from '../schema'
import { useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import ScaleButtons from './controls/scale-buttons.vue'
import SliderField from './controls/slider-field.vue'

defineOptions({ name: 'SurveyRate' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const { renderLabel } = useRenderContext()

const invalid = computed(() => (props.errors?.length ?? 0) > 0)
const range = computed(() => {
  const rule = getNumberRule(props.question)
  return {
    min: rule.min ?? 0,
    max: rule.max ?? 100,
    step: rule.step ?? 1
  }
})
const unit = computed(() => toText(getProp(props.question, 'unit')))
const lowText = computed(() => renderLabel(toText(getProp(props.question, 'lowText'))))
const highText = computed(() => renderLabel(toText(getProp(props.question, 'highText'))))
const answerText = computed(() => {
  const text = toText(modelValue.value)
  if (!text) {
    return ''
  }
  switch (props.question.type) {
    case SurveyQuestionTypeEnum.RATE:
    case SurveyQuestionTypeEnum.SCALE:
      return `${text} / ${range.value.max}`
    case SurveyQuestionTypeEnum.SLIDER:
      return unit.value ? `${text} ${unit.value}` : text
    default:
      return text
  }
})
</script>

<template>
  <AnswerText v-if="readonly" :text="answerText" />
  <div
    v-else-if="question.type === SurveyQuestionTypeEnum.RATE"
    class="flex flex-wrap items-center gap-8px"
  >
    <ElRate
      :model-value="modelValue ?? 0"
      :max="range.max"
      :allow-half="range.step < 1"
      :disabled="disabled"
      :clearable="!question.required"
      :aria-labelledby="labelId"
      :aria-invalid="invalid || undefined"
      class="survey-rate"
      @update:model-value="modelValue = $event || undefined"
    />
    <span v-if="modelValue" class="text-14px text-[var(--survey-text-secondary)]">
      {{ modelValue }} 分
    </span>
  </div>
  <SliderField
    v-else-if="question.type === SurveyQuestionTypeEnum.SLIDER"
    v-model="modelValue"
    class="max-w-560px"
    :min="range.min"
    :max="range.max"
    :step="range.step"
    :unit="unit"
    :disabled="disabled"
    :invalid="invalid"
    :label="renderLabel(question.title)"
  />
  <div v-else class="max-w-640px">
    <ScaleButtons
      v-model="modelValue"
      :min="range.min"
      :max="range.max"
      :clearable="!question.required"
      :disabled="disabled"
      :invalid="invalid"
      :label-id="labelId"
    />
    <div
      v-if="lowText || highText"
      class="mt-6px flex justify-between gap-16px text-12px text-[var(--survey-text-secondary)]"
    >
      <span>{{ lowText }}</span>
      <span class="text-right">{{ highText }}</span>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.survey-rate {
  --el-rate-icon-size: 28px;

  height: 44px;
}
</style>
