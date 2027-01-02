<!-- 打分题：星级、量表、NPS、滑块；星级与 NPS 可展示分值释义，并追问原因 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { isBlankText, toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import {
  asMap,
  getNumberRule,
  getProp,
  getScoreAnswerReason,
  getScoreAnswerValue,
  getScoreConfig,
  SURVEY_MAX_SCORE_REASON_LENGTH,
  SURVEY_SCORE_CONFIG_TYPES,
  toText
} from '../schema'
import { useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import HeartIcon from './controls/heart-icon.vue'
import ScaleButtons from './controls/scale-buttons.vue'
import SliderField from './controls/slider-field.vue'

defineOptions({ name: 'SurveyRate' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const HEART_ICONS = [HeartIcon, HeartIcon, HeartIcon] // 低、中、高分使用同一图标

const t = useSurveyText()
const { renderLabel } = useRenderContext()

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
const icon = computed(() => toText(getProp(props.question, 'icon')))
const isIconRate = computed(
  () => props.question.type === SurveyQuestionTypeEnum.RATE && icon.value !== 'number'
) // 是否以星星、爱心打分
const heartProps = computed(() =>
  icon.value === 'heart'
    ? { disabledVoidIcon: HeartIcon, icons: HEART_ICONS, voidIcon: HeartIcon }
    : {}
)

const score = computed({
  get: () => getScoreAnswerValue(modelValue.value) ?? undefined,
  set: (value) => {
    // 重复选择同一分值时，保留已填写的补充说明；切换分值则清空
    if (value !== score.value) {
      modelValue.value = value
    }
  }
}) // 选中的分值
const scoreConfig = computed(() =>
  SURVEY_SCORE_CONFIG_TYPES.includes(props.question.type)
    ? getScoreConfig(props.question, score.value ?? null)
    : {}
) // 选中分值的释义与追问设置
const explain = computed(() => toPlainText(scoreConfig.value.explain))
const inputShown = computed(() => scoreConfig.value.showInput === true)
const placeholder = computed(
  () => toPlainText(scoreConfig.value.placeholder) || t('reasonPlaceholder')
)
const scoreText = computed(() => {
  if (score.value === undefined) {
    return ''
  }
  const text = t('scoreText', { score: score.value })
  return explain.value ? `${text} · ${explain.value}` : text
})
const reason = computed({
  get: () => toText(asMap(modelValue.value).reason),
  set: (value) => {
    modelValue.value = isBlankText(value) ? score.value : { value: score.value, reason: value }
  }
}) // 补充说明，保留输入中的首尾空格

const invalid = computed(() => (props.errors?.length ?? 0) > 0)
const reasonInvalid = computed(() => invalid.value && inputShown.value)
const scoreInvalid = computed(() => invalid.value && !inputShown.value)

const answerText = computed(() => {
  const text = toText(score.value)
  if (!text) {
    return ''
  }
  switch (props.question.type) {
    case SurveyQuestionTypeEnum.NPS:
    case SurveyQuestionTypeEnum.RATE:
      return `${text} / ${range.value.max}${explain.value ? `（${explain.value}）` : ''}`
    case SurveyQuestionTypeEnum.SCALE:
      return `${text} / ${range.value.max}`
    case SurveyQuestionTypeEnum.SLIDER:
      return unit.value ? `${text} ${unit.value}` : text
    default:
      return text
  }
})
const answerReason = computed(() => getScoreAnswerReason(modelValue.value))
</script>

<template>
  <div v-if="readonly">
    <AnswerText :text="answerText" />
    <div v-if="answerReason" class="mt-4px flex text-14px">
      <span class="shrink-0 text-[var(--survey-text-secondary)]">{{ t('reasonLabel') }}</span>
      <AnswerText class="min-w-0" :text="answerReason" />
    </div>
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
    <div v-if="isIconRate" class="flex flex-wrap items-center gap-8px">
      <ElRate
        v-bind="heartProps"
        :model-value="score ?? 0"
        :max="range.max"
        :allow-half="range.step < 1"
        :disabled="disabled"
        :clearable="!question.required"
        :aria-labelledby="labelId"
        :aria-invalid="scoreInvalid || undefined"
        class="survey-rate"
        :class="{ 'is-heart': icon === 'heart' }"
        @update:model-value="score = $event || undefined"
      />
      <span v-if="scoreText" class="text-14px text-[var(--survey-text-secondary)]">
        {{ scoreText }}
      </span>
    </div>
    <template v-else>
      <ScaleButtons
        v-model="score"
        :min="Math.ceil(range.min)"
        :max="range.max"
        :clearable="!question.required"
        :disabled="disabled"
        :invalid="scoreInvalid"
        :label-id="labelId"
      />
      <div
        v-if="lowText || highText"
        class="mt-6px flex justify-between gap-16px text-12px text-[var(--survey-text-secondary)]"
      >
        <span>{{ lowText }}</span>
        <span class="text-right">{{ highText }}</span>
      </div>
      <div v-if="explain" class="mt-8px text-14px text-[var(--survey-text-secondary)]">
        {{ scoreText }}
      </div>
    </template>
    <ElCollapseTransition>
      <div v-if="inputShown">
        <div class="pb-4px pt-10px text-14px">
          {{ t('reason') }}
          <span v-if="scoreConfig.required" class="text-[var(--el-color-danger)]">*</span>
        </div>
        <ElInput
          v-model="reason"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 6 }"
          :maxlength="SURVEY_MAX_SCORE_REASON_LENGTH"
          show-word-limit
          :placeholder="placeholder"
          :disabled="disabled"
          :aria-label="t('reason')"
          :aria-required="scoreConfig.required || undefined"
          :aria-invalid="reasonInvalid || undefined"
        />
      </div>
    </ElCollapseTransition>
  </div>
</template>

<style lang="scss" scoped>
.survey-rate {
  --el-rate-icon-size: 28px;

  height: 44px;

  &.is-heart {
    --el-rate-fill-color: #f56c6c;
    --el-rate-void-color: #dcdfe6;
    --el-rate-disabled-void-color: #dcdfe6;
  }
}
</style>
