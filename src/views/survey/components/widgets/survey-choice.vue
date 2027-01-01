<!-- 选择题：单选、多选、图片单选、图片多选、判断 -->
<script lang="ts" setup>
import type { SurveyOption } from '@/api/survey/types'

import type { SurveyWidgetProps } from './types'

import { formatRatioAsPercent } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'

import {
  asMap,
  getIntProp,
  getProp,
  readKey,
  SURVEY_MAX_OTHER_TEXT_LENGTH,
  SURVEY_MULTI_CHOICE_TYPES,
  SURVEY_VOTE_TYPES,
  toText
} from '../schema'
import { getSlotTip, isSlotUnavailable, useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import {
  buildChoiceAnswer,
  formatChoice,
  getChoiceText,
  getValidChoiceKeys,
  toggleChoiceKey
} from './controls/choice'

defineOptions({ name: 'SurveyChoice' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const SAMPLE_VOTES = [12, 8, 5] // 预览时前几个选项的示例票数，其余选项为 0

const context = useRenderContext()
const { compact, renderLabel } = context
const groupName = useId()

const options = computed(() => props.options ?? props.question.options ?? [])
const multiple = computed(() => SURVEY_MULTI_CHOICE_TYPES.includes(props.question.type))
const isImage = computed(
  () =>
    props.question.type === SurveyQuestionTypeEnum.IMAGE_CHECKBOX ||
    props.question.type === SurveyQuestionTypeEnum.IMAGE_RADIO
)
const selectedKeys = computed(() => getValidChoiceKeys(options.value, modelValue.value))
const maxSelect = computed(() =>
  multiple.value ? Math.max(0, getIntProp(props.question, 'maxSelect', 0)) : 0
)
const otherPlaceholder = computed(
  () => toText(getProp(props.question, 'otherPlaceholder')) || '请补充说明'
)
const columns = computed(() => {
  const count = Math.max(0, Math.min(6, getIntProp(props.question, 'columns', 0)))
  return compact.value ? Math.min(2, count) : count
})
const isHorizontal = computed(
  () => columns.value === 0 && getProp(props.question, 'display') === 'horizontal'
)
const listStyle = computed(() =>
  columns.value > 0
    ? { gridTemplateColumns: `repeat(${columns.value}, minmax(0, 1fr))` }
    : undefined
)
const limitTip = computed(() => {
  if (!multiple.value) {
    return ''
  }
  const min = Math.min(getIntProp(props.question, 'minSelect', 0), options.value.length)
  const texts = [
    min > 0 ? `至少选 ${min} 项` : '',
    maxSelect.value > 0 ? `最多选 ${maxSelect.value} 项` : ''
  ]
  return texts.filter(Boolean).join('，')
})
const answerText = computed(() =>
  formatChoice(props.question.options ?? [], modelValue.value, renderLabel)
)
const invalid = computed(() => (props.errors?.length ?? 0) > 0)
const votable = computed(() => !props.child && SURVEY_VOTE_TYPES.includes(props.question.type))
const showVoteCount = computed(
  () => votable.value && getProp(props.question, 'showVoteCount') === true
)
const showVotePercent = computed(
  () => votable.value && getProp(props.question, 'showVotePercent') === true
)
const realVotes = computed(() => readKey(context.voteStats.value, props.question.key))
const isSampleVotes = computed(
  () =>
    context.mode.value === 'preview' &&
    !realVotes.value &&
    (showVoteCount.value || showVotePercent.value)
) // 预览没有真实票数，使用示例票数
const votes = computed(() => {
  if (!isSampleVotes.value) {
    return realVotes.value
  }
  const counts = Object.fromEntries(
    (props.question.options ?? []).map((option, index) => [option.key, SAMPLE_VOTES[index] ?? 0])
  )
  return {
    counts,
    total: Object.values(counts).reduce((sum, count) => sum + count, 0)
  }
})

/** 选项是否已选 */
function isSelected(option: SurveyOption): boolean {
  return selectedKeys.value.includes(option.key)
}

/** 选项是否不可选；已选的选项始终可以取消 */
function isDisabled(option: SurveyOption): boolean {
  if (props.disabled || isSelected(option)) {
    return !!props.disabled
  }
  const reachMax =
    maxSelect.value > 0 && selectedKeys.value.length >= maxSelect.value && !option.exclusive
  return reachMax || isSlotUnavailable(context, props.question, option.key)
}

/** 获取选项的票数，没有票时为 0 */
function getVoteCount(option: SurveyOption): number {
  return readKey(votes.value?.counts, option.key) ?? 0
}

/** 获取选项的票数占比；多选题按作答人数计算，各选项合计可能超过 100% */
function getVotePercent(option: SurveyOption): string {
  return `${formatRatioAsPercent(getVoteCount(option), votes.value?.total ?? 0, 1)}%`
}

/** 获取选项旁的提示：票数与名额余量 */
function getOptionTip(option: SurveyOption): string {
  const voteText = showVoteCount.value && votes.value ? `${getVoteCount(option)} 票` : ''
  return [voteText, getSlotTip(context, props.question, option.key)].filter(Boolean).join(' · ')
}

/** 选中或取消选项 */
function handleChange(option: SurveyOption) {
  const keys = multiple.value
    ? toggleChoiceKey(options.value, selectedKeys.value, option.key)
    : [option.key]
  modelValue.value = buildChoiceAnswer(keys, asMap(modelValue.value).texts)
}

/** 非必答的单选再次点击已选项时清空 */
function handleClick(option: SurveyOption) {
  if (!multiple.value && !props.question.required && isSelected(option)) {
    modelValue.value = undefined
  }
}

/** 更新补充文本 */
function handleText(option: SurveyOption, text: string) {
  const texts = { ...asMap(asMap(modelValue.value).texts) }
  if (text) {
    texts[option.key] = text
  } else {
    delete texts[option.key]
  }
  modelValue.value = buildChoiceAnswer(selectedKeys.value, texts)
}
</script>

<template>
  <AnswerText v-if="readonly" :text="answerText" />
  <div v-else class="survey-choice" :class="{ 'is-compact': compact, 'is-image': isImage }">
    <div v-if="limitTip" class="survey-choice__limit">{{ limitTip }}</div>
    <div v-if="isSampleVotes" class="survey-choice__limit">票数为示例，正式填写时展示实时票数</div>
    <div
      class="survey-choice__list"
      :class="{ 'is-horizontal': isHorizontal && !isImage }"
      :style="listStyle"
      :role="multiple ? 'group' : 'radiogroup'"
      :aria-labelledby="labelId"
    >
      <div v-for="(option, index) in options" :key="option.key" class="survey-choice__item">
        <label
          class="survey-choice__option"
          :class="{ 'is-active': isSelected(option), 'is-disabled': isDisabled(option) }"
        >
          <img
            v-if="isImage && option.image"
            class="survey-choice__image"
            :src="option.image"
            :alt="renderLabel(option.label)"
            loading="lazy"
          />
          <span v-else-if="isImage" class="survey-choice__image is-empty">暂无图片</span>
          <span class="survey-choice__content">
            <input
              class="survey-choice__input"
              :type="multiple ? 'checkbox' : 'radio'"
              :name="groupName"
              :checked="isSelected(option)"
              :disabled="isDisabled(option)"
              :aria-invalid="(invalid && index === 0) || undefined"
              @change="handleChange(option)"
              @click="handleClick(option)"
            />
            <span class="survey-choice__text">
              <span class="survey-choice__label">{{ renderLabel(option.label) }}</span>
              <span v-if="option.description" class="survey-choice__description">
                {{ option.description }}
              </span>
            </span>
            <span v-if="getOptionTip(option)" class="survey-choice__tip">
              {{ getOptionTip(option) }}
            </span>
          </span>
          <span v-if="showVotePercent && votes" class="survey-choice__vote">
            <span class="survey-choice__track">
              <span class="survey-choice__bar" :style="{ width: getVotePercent(option) }"></span>
            </span>
            <span class="survey-choice__percent">{{ getVotePercent(option) }}</span>
          </span>
        </label>
        <ElInput
          v-if="option.other && isSelected(option)"
          class="survey-choice__other"
          :model-value="getChoiceText(modelValue, option.key)"
          :disabled="disabled"
          :aria-label="`${renderLabel(option.label)}，补充说明`"
          :placeholder="otherPlaceholder"
          :maxlength="SURVEY_MAX_OTHER_TEXT_LENGTH"
          @update:model-value="handleText(option, $event)"
        />
      </div>
    </div>
    <div v-if="options.length === 0" class="survey-choice__limit">暂无可选项</div>
  </div>
</template>

<style lang="scss" scoped>
.survey-choice {
  &__limit {
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--survey-text-secondary);
  }

  &__list {
    display: grid;
    gap: 4px 16px;

    &.is-horizontal {
      display: flex;
      flex-wrap: wrap;
    }
  }

  &__option {
    display: block;
    cursor: pointer;

    &.is-disabled {
      cursor: not-allowed;
    }

    &.is-disabled:not(.is-active) .survey-choice__label {
      color: var(--survey-text-secondary);
    }
  }

  &__content {
    display: flex;
    min-height: 36px;
    padding: 4px 0;
    align-items: center;
    gap: 10px;
  }

  &__input {
    width: 18px;
    height: 18px;
    margin: 0;
    cursor: inherit;
    accent-color: var(--survey-primary);
    flex: none;

    &:focus-visible {
      outline: 2px solid var(--survey-primary);
      outline-offset: 2px;
    }
  }

  &__text {
    display: grid;
    min-width: 0;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  &__description {
    font-size: 12px;
    color: var(--survey-text-secondary);
  }

  &__tip {
    margin-left: auto;
    font-size: 12px;
    color: var(--survey-text-secondary);
    white-space: nowrap;
  }

  &__vote {
    display: flex;
    min-width: 160px;
    padding: 0 0 6px 28px;
    font-size: 12px;
    color: var(--survey-text-secondary);
    align-items: center;
    gap: 8px;
  }

  &__track {
    height: 6px;
    overflow: hidden;
    background: var(--survey-border);
    border-radius: 3px;
    flex: 1;
  }

  &__bar {
    display: block;
    height: 100%;
    background: var(--survey-primary);
  }

  &__percent {
    width: 44px;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  &__other {
    max-width: 360px;
    margin: 0 0 8px 28px;
  }

  &__image {
    display: block;
    width: 100%;
    height: 140px;
    background: var(--survey-bg);
    object-fit: contain;

    &.is-empty {
      font-size: 13px;
      line-height: 140px;
      color: var(--survey-text-secondary);
      text-align: center;
    }
  }

  &.is-compact {
    .survey-choice__list {
      gap: 8px;
    }

    .survey-choice__option {
      border: 1px solid var(--survey-border);
      border-radius: 6px;

      &.is-active {
        border-color: var(--survey-primary);
      }
    }

    .survey-choice__content {
      min-height: 44px;
      padding: 6px 12px;
    }

    .survey-choice__vote {
      min-width: 0;
      padding: 0 12px 8px;
    }

    .survey-choice__other {
      width: 100%;
      max-width: none;
      margin: 8px 0 0;
    }
  }

  &.is-image {
    .survey-choice__list {
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
      gap: 12px;
    }

    .survey-choice__option {
      overflow: hidden;
      border: 1px solid var(--survey-border);
      border-radius: 6px;

      &.is-active {
        border-color: var(--survey-primary);
      }
    }

    .survey-choice__content {
      padding: 6px 12px;
    }

    .survey-choice__vote {
      min-width: 0;
      padding: 0 12px 8px;
    }

    .survey-choice__other {
      width: 100%;
      max-width: none;
      margin: 8px 0 0;
    }
  }

  &.is-image.is-compact .survey-choice__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
