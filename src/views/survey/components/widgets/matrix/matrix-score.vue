<!-- 矩阵量表、矩阵评分、矩阵滑块：每行一个打分控件 -->
<script lang="ts" setup>
import type { SurveyAxis } from '@/api/survey/types'

import type { SurveyWidgetProps } from '../types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { asMap, getNumberRule, getProp, isEmptyValue, readKey, toText } from '../../schema'
import { useRenderContext } from '../context'
import ScaleButtons from '../controls/scale-buttons.vue'
import SliderField from '../controls/slider-field.vue'

defineOptions({ name: 'SurveyMatrixScore' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const STAR_WIDTH = 30 // 单颗星的宽度，含间距

const t = useSurveyText()
const { compact, renderLabel } = useRenderContext()

const rows = computed(() => props.rows ?? props.question.rows ?? [])
const unit = computed(() => toText(getProp(props.question, 'unit')))
const lowText = computed(() => renderLabel(toText(getProp(props.question, 'lowText'))))
const highText = computed(() => renderLabel(toText(getProp(props.question, 'highText'))))
const range = computed(() => {
  const rule = getNumberRule(props.question)
  return {
    min: rule.min ?? 0,
    max: rule.max ?? 100,
    step: rule.step ?? 1
  }
})
const showTexts = computed(() => !props.readonly && !!(lowText.value || highText.value))
const textsStyle = computed(() =>
  props.question.type === SurveyQuestionTypeEnum.MATRIX_RATE
    ? { width: 'fit-content', minWidth: `${range.value.max * STAR_WIDTH}px` }
    : undefined
) // 星星不占满整行，两端文案与首尾的星对齐

/** 获取一行的分值 */
function getValue(row: SurveyAxis) {
  return readKey(asMap(modelValue.value), row.key)
}

/** 行是否有错误 */
function isInvalid(row: SurveyAxis): boolean {
  return !!props.errors?.some((error) => error.rowKey === row.key)
}

/** 行是否必答 */
function isRequired(row: SurveyAxis): boolean {
  return !!props.question.required || !!row.required
}

/** 更新一行的分值 */
function handleChange(row: SurveyAxis, value: unknown) {
  const data = { ...asMap(modelValue.value) }
  if (value === undefined) {
    delete data[row.key]
  } else {
    data[row.key] = value
  }
  modelValue.value = isEmptyValue(data) ? undefined : data
}
</script>

<template>
  <div class="matrix-score" :class="{ 'is-compact': compact }">
    <!-- 宽屏在控件上方统一展示两端文案，窄屏逐行展示 -->
    <div v-if="showTexts && !compact" class="matrix-score__header">
      <div class="matrix-score__texts" :style="textsStyle">
        <span>{{ lowText }}</span>
        <span>{{ highText }}</span>
      </div>
    </div>
    <div v-for="row in rows" :key="row.key" class="matrix-score__row">
      <div class="matrix-score__label" :class="{ 'is-error': isInvalid(row) }">
        {{ renderLabel(row.label) }}
        <span v-if="row.required && !question.required" class="matrix-score__required">*</span>
      </div>
      <div v-if="readonly">
        {{ toText(getValue(row)) ? `${toText(getValue(row))} ${unit}` : t('unanswered') }}
      </div>
      <ElRate
        v-else-if="question.type === SurveyQuestionTypeEnum.MATRIX_RATE"
        class="matrix-score__rate"
        :model-value="getValue(row) ?? 0"
        :max="range.max"
        :allow-half="range.step < 1"
        :disabled="disabled"
        :clearable="!isRequired(row)"
        :aria-label="renderLabel(row.label)"
        :aria-invalid="isInvalid(row) || undefined"
        @update:model-value="handleChange(row, $event || undefined)"
      />
      <SliderField
        v-else-if="question.type === SurveyQuestionTypeEnum.MATRIX_SLIDER"
        :model-value="getValue(row)"
        :min="range.min"
        :max="range.max"
        :step="range.step"
        :unit="unit"
        :disabled="disabled"
        :invalid="isInvalid(row)"
        :label="renderLabel(row.label)"
        @update:model-value="handleChange(row, $event)"
      />
      <ScaleButtons
        v-else
        :model-value="getValue(row)"
        :min="range.min"
        :max="range.max"
        :clearable="!isRequired(row)"
        :disabled="disabled"
        :invalid="isInvalid(row)"
        :label="renderLabel(row.label)"
        @update:model-value="handleChange(row, $event)"
      />
      <div v-if="showTexts && compact" class="matrix-score__texts" :style="textsStyle">
        <span>{{ lowText }}</span>
        <span>{{ highText }}</span>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.matrix-score {
  &__header {
    padding-left: 196px;
  }

  &__texts {
    display: flex;
    max-width: 100%;
    font-size: 12px;
    line-height: 1.5;
    color: var(--survey-text-secondary);
    justify-content: space-between;
    gap: 16px;

    span {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    span:last-child {
      text-align: right;
    }
  }

  &__row {
    display: grid;
    padding: 8px 0;
    border-bottom: 1px solid var(--survey-border);
    grid-template-columns: 180px minmax(0, 1fr);
    align-items: center;
    gap: 16px;
  }

  &__label {
    overflow-wrap: anywhere;

    &.is-error {
      color: var(--el-color-danger);
    }
  }

  &__required {
    color: var(--el-color-danger);
  }

  &__rate {
    --el-rate-icon-size: 24px;

    height: 40px;
  }

  &.is-compact {
    .matrix-score__row {
      padding: 12px 0;
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
  }
}
</style>
