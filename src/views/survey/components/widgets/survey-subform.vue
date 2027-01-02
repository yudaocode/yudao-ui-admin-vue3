<!-- 子表单：每行一张卡片，子题复用题型组件 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'
import type { SurveyAnswerError } from '../schema'

import type { SurveyWidgetProps } from './types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { readKey } from '../schema'
import { useRenderContext } from './context'
import { useDynamicRows } from './controls/dynamic-rows'

defineOptions({ name: 'SurveySubform' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const t = useSurveyText()
const { compact, getWidget, renderLabel } = useRenderContext()
const { rows, canAdd, canRemove, addRow, removeRow, updateRow } = useDynamicRows(
  () => props.question,
  modelValue
)
const id = useId()

const children = computed(() => props.question.children ?? [])

/** 获取子题的错误 */
function getErrors(index: number, child: SurveyQuestion): SurveyAnswerError[] {
  return (props.errors ?? []).filter(
    (error) => error.rowKey === `#${index + 1}` && error.columnKey === child.key
  )
}

/** 更新子题答案 */
function handleChange(index: number, child: SurveyQuestion, value: unknown) {
  const row = { ...rows.value[index] }
  if (value === undefined || value === null) {
    delete row[child.key]
  } else {
    row[child.key] = value
  }
  updateRow(index, row)
}
</script>

<template>
  <div v-if="readonly && !modelValue" class="survey-subform__empty">{{ t('unanswered') }}</div>
  <div v-else class="survey-subform" :class="{ 'is-compact': compact }">
    <div v-for="(row, index) in rows" :key="index" class="survey-subform__card">
      <div class="survey-subform__title">
        <span>{{ t('rowNumber', { index: index + 1 }) }}</span>
        <button
          v-if="!readonly"
          type="button"
          class="survey-subform__remove"
          :disabled="disabled || !canRemove"
          :aria-label="t('removeItem', { name: t('rowNumber', { index: index + 1 }) })"
          @click="removeRow(index)"
        >
          {{ t('remove') }}
        </button>
      </div>
      <div class="survey-subform__fields">
        <div
          v-for="child in children"
          :key="child.key"
          role="group"
          :aria-labelledby="`${id}-${index}-${child.key}`"
          :class="{ 'is-wide': child.type === SurveyQuestionTypeEnum.INPUT_TEXTAREA }"
        >
          <div :id="`${id}-${index}-${child.key}`" class="survey-subform__label">
            {{ renderLabel(child.title) }}
            <span v-if="child.required" class="survey-subform__required">*</span>
          </div>
          <component
            :is="getWidget(child.type)"
            :question="child"
            :model-value="readKey(row, child.key)"
            :disabled="disabled"
            :readonly="readonly"
            :errors="getErrors(index, child)"
            :label-id="`${id}-${index}-${child.key}`"
            child
            @update:model-value="handleChange(index, child, $event)"
          />
        </div>
      </div>
    </div>
    <button
      v-if="!readonly"
      type="button"
      class="survey-subform__add"
      :disabled="disabled || !canAdd"
      @click="addRow"
    >
      {{ canAdd ? t('addRow') : t('maxRowsReached') }}
    </button>
  </div>
</template>

<style lang="scss" scoped>
.survey-subform {
  display: grid;
  gap: 12px;

  &__empty {
    color: var(--survey-text-secondary);
  }

  &__card {
    padding: 12px 16px 16px;
    border: 1px solid var(--survey-border);
    border-radius: 6px;
  }

  &__title {
    display: flex;
    margin-bottom: 8px;
    font-weight: 500;
    justify-content: space-between;
    align-items: center;
  }

  &__fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;

    .is-wide {
      grid-column: 1 / -1;
    }
  }

  &__label {
    margin-bottom: 4px;
    font-size: 13px;
    color: var(--survey-text-secondary);
  }

  &__required {
    color: var(--el-color-danger);
  }

  &__remove {
    min-height: 32px;
    padding: 0 4px;
    color: var(--el-color-danger);
    cursor: pointer;
    background: transparent;
    border: 0;

    &:disabled {
      cursor: not-allowed;
      opacity: 0.4;
    }
  }

  &__add {
    height: 44px;
    font-size: 14px;
    color: var(--survey-primary);
    cursor: pointer;
    background: transparent;
    border: 1px dashed var(--survey-border);
    border-radius: 6px;

    &:disabled {
      color: var(--survey-text-secondary);
      cursor: not-allowed;
    }
  }

  &.is-compact {
    .survey-subform__card {
      padding: 12px;
    }

    .survey-subform__fields {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
