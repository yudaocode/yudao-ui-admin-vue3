<!-- 填空：多项填空逐行排列，横向填空嵌入句子 -->
<script lang="ts" setup>
import type { SurveyAxis } from '@/api/survey/types'

import type { SurveyWidgetProps } from './types'

import { SurveyCellTypeEnum, SurveyQuestionTypeEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { asMap, getBlankLabel, getProp, isEmptyValue, readKey, toText } from '../schema'
import NumberField from './controls/number-field.vue'
import { useRenderContext } from './context'

defineOptions({ name: 'SurveyMultiBlank' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const t = useSurveyText()
const { compact, renderLabel } = useRenderContext()
const blanks = computed(() => props.question.blanks ?? [])
const isHorizontal = computed(() => props.question.type === SurveyQuestionTypeEnum.HORZ_BLANK)

/** 句子片段；模板中的占位符不足时，多出的填空接在句末 */
const segments = computed(() => {
  const texts = renderLabel(toText(getProp(props.question, 'template'))).split(/_{3,}/)
  const count = Math.max(texts.length, blanks.value.length)
  return Array.from({ length: count }, (_, index) => ({
    text: texts[index] ?? '',
    blank: blanks.value[index] as SurveyAxis | undefined
  }))
})

/** 填空项是否必填 */
function isRequired(blank: SurveyAxis): boolean {
  return props.question.required === true || blank.required === true
}

/** 获取填空项的错误提示，没有错误时返回空串 */
function getError(blank: SurveyAxis): string {
  return props.errors?.find((error) => error.columnKey === blank.key)?.message ?? ''
}

/** 填空项是否有错误 */
function isInvalid(blank: SurveyAxis): boolean {
  return !!props.errors?.some((error) => error.columnKey === blank.key)
}

/** 获取句子中填空项的无障碍名称，没有名称时按序号返回 */
function getAriaLabel(blank: SurveyAxis, index: number): string {
  return renderLabel(blank.label) || getBlankLabel(blank, index)
}

/** 获取填空项的值 */
function getValue(blank: SurveyAxis) {
  return readKey(asMap(modelValue.value), blank.key)
}

/** 更新填空项 */
function handleChange(blank: SurveyAxis, value: unknown) {
  const data = { ...asMap(modelValue.value) }
  if (value === undefined || value === '') {
    delete data[blank.key]
  } else {
    data[blank.key] = value
  }
  modelValue.value = isEmptyValue(data) ? undefined : data
}
</script>

<template>
  <div v-if="isHorizontal" class="horz-blank">
    <template v-for="(segment, index) in segments" :key="index">
      <span class="whitespace-pre-wrap">{{ segment.text }}</span>
      <template v-if="segment.blank">
        <span v-if="readonly" class="horz-blank__answer">
          {{ toText(getValue(segment.blank)) || '____' }}
        </span>
        <NumberField
          v-else-if="segment.blank.type === SurveyCellTypeEnum.NUMBER"
          class="horz-blank__input"
          :model-value="getValue(segment.blank)"
          :disabled="disabled"
          :invalid="isInvalid(segment.blank)"
          :placeholder="segment.blank.placeholder"
          :aria-label="getAriaLabel(segment.blank, index)"
          @update:model-value="handleChange(segment.blank, $event)"
        />
        <ElInput
          v-else
          class="horz-blank__input is-text"
          :model-value="toText(getValue(segment.blank))"
          :disabled="disabled"
          :placeholder="segment.blank.placeholder"
          :aria-label="getAriaLabel(segment.blank, index)"
          :aria-invalid="isInvalid(segment.blank) || undefined"
          autocomplete="off"
          @update:model-value="handleChange(segment.blank, $event)"
        />
      </template>
    </template>
  </div>
  <div v-else class="multi-blank" :class="{ 'is-compact': compact }">
    <div v-for="blank in blanks" :key="blank.key" class="multi-blank__row">
      <div class="multi-blank__label">
        {{ renderLabel(blank.label) }}
        <span v-if="isRequired(blank)" class="text-[var(--el-color-danger)]">*</span>
      </div>
      <div v-if="readonly" class="multi-blank__input">
        {{ toText(getValue(blank)) || t('unanswered') }}
      </div>
      <NumberField
        v-else-if="blank.type === SurveyCellTypeEnum.NUMBER"
        class="multi-blank__input"
        :model-value="getValue(blank)"
        :disabled="disabled"
        :invalid="isInvalid(blank)"
        :placeholder="blank.placeholder || t('numberPlaceholder')"
        :aria-label="renderLabel(blank.label)"
        @update:model-value="handleChange(blank, $event)"
      />
      <ElInput
        v-else
        class="multi-blank__input"
        :model-value="toText(getValue(blank))"
        :disabled="disabled"
        :placeholder="blank.placeholder || t('inputPlaceholder')"
        :aria-label="renderLabel(blank.label)"
        :aria-invalid="isInvalid(blank) || undefined"
        autocomplete="off"
        @update:model-value="handleChange(blank, $event)"
      />
      <div v-if="isInvalid(blank)" class="multi-blank__error" role="alert">
        {{ getError(blank) }}
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.horz-blank {
  line-height: 44px;

  &__input {
    display: inline-flex;
    width: 120px;
    min-width: 80px;
    margin: 0 4px;
    vertical-align: middle;

    &.is-text {
      width: 160px;
    }
  }

  &__answer {
    padding: 0 6px;
    border-bottom: 1px solid var(--survey-border);
  }
}

.multi-blank {
  display: grid;
  gap: 12px;

  &__row {
    display: grid;
    grid-template-columns: minmax(80px, 160px) minmax(0, 1fr);
    align-items: center;
    gap: 4px 12px;
  }

  &__label {
    overflow-wrap: anywhere;
  }

  &__input {
    width: 100%;
  }

  &__error {
    font-size: 13px;
    line-height: 1.6;
    color: var(--el-color-danger);
    grid-column: 2;
  }

  &.is-compact &__row {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
  }

  &.is-compact &__error {
    grid-column: 1;
  }
}
</style>
