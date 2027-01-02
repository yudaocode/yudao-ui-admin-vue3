<!-- 排序与比重 -->
<script lang="ts" setup>
import type { SurveyOption } from '@/api/survey/types'

import type { SurveyWidgetProps } from './types'

import { addNumber, parseNumber, toNumberText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { asKeys, asMap, findByKey, isEmptyValue, readKey, toText } from '../schema'
import { useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import NumberField from './controls/number-field.vue'

defineOptions({ name: 'SurveySort' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const t = useSurveyText()
const { renderLabel } = useRenderContext()

const dragKey = ref('') // 正在拖动的选项

const isProportion = computed(() => props.question.type === SurveyQuestionTypeEnum.PROPORTION)
const invalid = computed(() => (props.errors?.length ?? 0) > 0)
const options = computed(() => props.options ?? props.question.options ?? [])
const sortedOptions = computed(() =>
  asKeys(modelValue.value)
    .map((key) => findByKey(options.value, key))
    .filter((option): option is SurveyOption => !!option)
)
const pendingOptions = computed(() =>
  options.value.filter((option) => !sortedOptions.value.includes(option))
)
const total = computed(() => {
  const data = asMap(modelValue.value)
  const sum = options.value.reduce(
    (result, option) => addNumber(result, parseNumber(readKey(data, option.key)) ?? 0),
    0
  )
  return toNumberText(sum)
})
const answerText = computed(() => {
  if (!isProportion.value) {
    return sortedOptions.value
      .map((option, index) => `${index + 1}. ${renderLabel(option.label)}`)
      .join('\n')
  }
  const data = asMap(modelValue.value)
  return options.value
    .filter((option) => toText(readKey(data, option.key)))
    .map((option) => `${renderLabel(option.label)}：${toText(readKey(data, option.key))}%`)
    .join('\n')
})

/** 更新排序结果 */
function updateKeys(keys: string[]) {
  modelValue.value = keys.length > 0 ? keys : undefined
}

/** 加入排序；只剩最后一项时自动排在末尾 */
function handleAdd(option: SurveyOption) {
  const keys = [...sortedOptions.value.map((item) => item.key), option.key]
  const rest = pendingOptions.value.filter((item) => item.key !== option.key)
  updateKeys(rest.length === 1 ? [...keys, rest[0].key] : keys)
}

/** 移动到指定名次 */
function moveTo(key: string, index: number) {
  const keys = sortedOptions.value.map((item) => item.key).filter((item) => item !== key)
  keys.splice(index, 0, key)
  updateKeys(keys)
}

/** 移出排序 */
function handleRemove(option: SurveyOption) {
  updateKeys(sortedOptions.value.map((item) => item.key).filter((item) => item !== option.key))
}

/** 拖动经过其它选项时实时换位 */
function handleDragEnter(index: number) {
  if (dragKey.value && sortedOptions.value[index]?.key !== dragKey.value) {
    moveTo(dragKey.value, index)
  }
}

/** 更新比重 */
function handleProportion(option: SurveyOption, value: unknown) {
  const data = { ...asMap(modelValue.value) }
  if (value === undefined) {
    delete data[option.key]
  } else {
    data[option.key] = value
  }
  modelValue.value = isEmptyValue(data) ? undefined : data
}
</script>

<template>
  <AnswerText v-if="readonly" :text="answerText" />
  <div v-else-if="isProportion" class="survey-sort">
    <div v-for="option in options" :key="option.key" class="survey-sort__row">
      <span class="survey-sort__label">{{ renderLabel(option.label) }}</span>
      <NumberField
        class="survey-sort__number"
        :model-value="readKey(asMap(modelValue), option.key)"
        :disabled="disabled"
        :invalid="invalid"
        :min="0"
        unit="%"
        placeholder="0"
        :aria-label="renderLabel(option.label)"
        @update:model-value="handleProportion(option, $event)"
      />
    </div>
    <div class="survey-sort__total" :class="{ 'is-done': total === '100' }" aria-live="polite">
      {{ t('proportionTotal', { total }) }}
    </div>
  </div>
  <div v-else class="survey-sort">
    <div v-if="pendingOptions.length > 0" class="survey-sort__tip">{{ t('sortTip') }}</div>
    <TransitionGroup v-if="sortedOptions.length > 0" name="survey-sort" tag="div" role="list">
      <div
        v-for="(option, index) in sortedOptions"
        :key="option.key"
        class="survey-sort__row"
        :class="{ 'is-dragging': dragKey === option.key }"
        role="listitem"
        :draggable="!disabled"
        @dragstart="dragKey = option.key"
        @dragenter.prevent="handleDragEnter(index)"
        @dragover.prevent
        @dragend="dragKey = ''"
        @drop.prevent
      >
        <span class="survey-sort__rank">{{ index + 1 }}</span>
        <span class="survey-sort__label">{{ renderLabel(option.label) }}</span>
        <button
          type="button"
          class="survey-sort__action"
          :disabled="disabled || index === 0"
          :aria-label="t('sortUp', { label: renderLabel(option.label) })"
          @click="moveTo(option.key, index - 1)"
        >
          <Icon icon="ep:top" />
        </button>
        <button
          type="button"
          class="survey-sort__action"
          :disabled="disabled || index === sortedOptions.length - 1"
          :aria-label="t('sortDown', { label: renderLabel(option.label) })"
          @click="moveTo(option.key, index + 1)"
        >
          <Icon icon="ep:bottom" />
        </button>
        <button
          type="button"
          class="survey-sort__action"
          :disabled="disabled"
          :aria-label="t('sortRemove', { label: renderLabel(option.label) })"
          @click="handleRemove(option)"
        >
          <Icon icon="ep:close" />
        </button>
      </div>
    </TransitionGroup>
    <button
      v-for="(option, index) in pendingOptions"
      :key="option.key"
      type="button"
      class="survey-sort__row is-pending"
      :disabled="disabled"
      :aria-invalid="(invalid && index === 0) || undefined"
      @click="handleAdd(option)"
    >
      <span class="survey-sort__rank"></span>
      <span class="survey-sort__label">{{ renderLabel(option.label) }}</span>
    </button>
  </div>
</template>

<style lang="scss" scoped>
.survey-sort {
  max-width: 560px;

  &__tip {
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--survey-text-secondary);
  }

  &__row {
    display: flex;
    width: 100%;
    min-height: 44px;
    padding: 4px 8px 4px 12px;
    margin-bottom: 8px;
    font-size: 14px;
    color: var(--survey-text);
    text-align: left;
    background: var(--survey-surface);
    border: 1px solid var(--survey-border);
    border-radius: 6px;
    box-sizing: border-box;
    align-items: center;
    gap: 8px;

    &[draggable='true'] {
      cursor: grab;
    }

    &.is-pending {
      cursor: pointer;
      border-style: dashed;

      &:disabled {
        cursor: default;
      }
    }

    &.is-dragging {
      opacity: 0.5;
    }
  }

  &__rank {
    width: 24px;
    height: 24px;
    font-size: 13px;
    line-height: 24px;
    color: var(--survey-on-primary);
    text-align: center;
    background: var(--survey-primary);
    border-radius: 50%;
    flex: none;

    &:empty {
      background: transparent;
      border: 1px solid var(--survey-border);
      box-sizing: border-box;
    }
  }

  &__label {
    min-width: 0;
    flex: 1;
    overflow-wrap: anywhere;
  }

  &__number {
    width: 120px;
    flex: none;
  }

  &__action {
    display: inline-flex;
    width: 36px;
    height: 36px;
    padding: 0;
    color: var(--survey-text-secondary);
    cursor: pointer;
    background: transparent;
    border: 0;
    align-items: center;
    justify-content: center;
    flex: none;

    &:disabled {
      cursor: default;
      opacity: 0.4;
    }

    &:focus-visible {
      outline: 2px solid var(--survey-primary);
    }
  }

  &__total {
    font-size: 13px;
    color: var(--el-color-warning);

    &.is-done {
      color: var(--survey-text-secondary);
    }
  }
}

.survey-sort-move {
  transition: transform 0.15s;
}
</style>
