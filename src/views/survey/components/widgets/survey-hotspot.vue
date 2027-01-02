<!-- 图片热点：点击底图上的热区作答，单选或多选；底图无法显示时，热区按普通选项排列 -->
<script lang="ts" setup>
import type { SurveyOption } from '@/api/survey/types'

import type { SurveyWidgetProps } from './types'

import { useSurveyText } from '@/views/survey/utils'

import { asMap, getProp, isMultiChoice, toText } from '../schema'
import { getSlotTip, isSlotUnavailable, useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import {
  buildChoiceAnswer,
  formatChoice,
  getMaxSelect,
  getSelectLimitTip,
  getValidChoiceKeys,
  toggleChoiceKey
} from './controls/choice'
import { getHotspotStyle } from './controls/hotspot'

defineOptions({ name: 'SurveyHotspot' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const t = useSurveyText()
const context = useRenderContext()
const { renderLabel } = context
const groupName = useId()

const imageFailed = ref(false) // 底图是否加载失败

const image = computed(() => toText(getProp(props.question, 'image')))
const options = computed(() => props.options ?? props.question.options ?? [])
const multiple = computed(() => isMultiChoice(props.question))
const maxSelect = computed(() => getMaxSelect(props.question))
const limitTip = computed(() => getSelectLimitTip(props.question, options.value.length, t))
const selectedKeys = computed(() => getValidChoiceKeys(options.value, modelValue.value))
const selectedOptions = computed(() => options.value.filter(isSelected))
const answerText = computed(() =>
  formatChoice(props.question.options ?? [], modelValue.value, renderLabel)
)
const invalid = computed(() => (props.errors?.length ?? 0) > 0)

/** 热区是否已选 */
function isSelected(option: SurveyOption): boolean {
  return selectedKeys.value.includes(option.key)
}

/** 热区是否不可选；已选的热区始终可以取消 */
function isDisabled(option: SurveyOption): boolean {
  if (props.disabled || isSelected(option)) {
    return !!props.disabled
  }
  const reachMax = maxSelect.value > 0 && selectedKeys.value.length >= maxSelect.value
  return reachMax || isSlotUnavailable(context, props.question, option.key)
}

/** 获取热区名称，有名额限制时附带余量 */
function getAreaText(option: SurveyOption): string {
  const tip = getSlotTip(context, props.question, option.key)
  const text = renderLabel(option.label)
  return tip
    ? t('textWithTip', {
        text,
        tip
      })
    : text
}

/** 选中或取消热区 */
function handleChange(option: SurveyOption) {
  const keys = multiple.value
    ? toggleChoiceKey(options.value, selectedKeys.value, option.key)
    : [option.key]
  modelValue.value = buildChoiceAnswer(keys, asMap(modelValue.value).texts)
}

/** 非必答的单选再次点击已选热区时清空 */
function handleClick(option: SurveyOption) {
  if (!multiple.value && !props.question.required && isSelected(option)) {
    modelValue.value = undefined
  }
}

/** 更换底图后，重新尝试加载 */
watch(image, () => (imageFailed.value = false))
</script>

<template>
  <AnswerText v-if="readonly" :text="answerText" />
  <div v-else class="survey-hotspot">
    <div v-if="limitTip" class="survey-hotspot__tip">{{ limitTip }}</div>
    <div v-if="!image" class="survey-hotspot__empty">{{ t('hotspotNoImage') }}</div>
    <div v-else-if="imageFailed" class="survey-hotspot__tip">{{ t('hotspotImageFailed') }}</div>
    <div
      v-if="image"
      class="survey-hotspot__stage"
      :class="{ 'is-failed': imageFailed }"
      :role="multiple ? 'group' : 'radiogroup'"
      :aria-labelledby="labelId"
    >
      <img
        v-if="!imageFailed"
        class="survey-hotspot__image"
        :src="image"
        alt=""
        draggable="false"
        @error="imageFailed = true"
      />
      <label
        v-for="(option, index) in options"
        :key="option.key"
        class="survey-hotspot__area"
        :class="{ 'is-active': isSelected(option), 'is-disabled': isDisabled(option) }"
        :style="imageFailed ? undefined : getHotspotStyle(option)"
        :title="getAreaText(option)"
      >
        <input
          class="survey-hotspot__input"
          :type="multiple ? 'checkbox' : 'radio'"
          :name="groupName"
          :checked="isSelected(option)"
          :disabled="isDisabled(option)"
          :aria-invalid="(invalid && index === 0) || undefined"
          @change="handleChange(option)"
          @click="handleClick(option)"
        />
        <span class="survey-hotspot__label">{{ getAreaText(option) }}</span>
        <span v-if="isSelected(option)" class="survey-hotspot__check">
          <Icon icon="ep:check" :size="12" />
        </span>
      </label>
    </div>
    <div v-if="image && options.length === 0" class="survey-hotspot__tip">{{
      t('hotspotNoArea')
    }}</div>
    <!-- 热区较小时名称可能显示不全，在下方列出已选的热区 -->
    <div
      v-if="selectedOptions.length > 0"
      class="mt-8px flex flex-wrap items-center gap-8px text-13px"
      aria-live="polite"
    >
      {{ t('selectedLabel') }}
      <ElTag v-for="option in selectedOptions" :key="option.key" class="!h-auto !whitespace-normal">
        {{ renderLabel(option.label) }}
      </ElTag>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.survey-hotspot {
  &__tip {
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--survey-text-secondary);
  }

  &__empty {
    padding: 48px 16px;
    font-size: 13px;
    color: var(--survey-text-secondary);
    text-align: center;
    background: var(--survey-bg);
    border: 1px dashed var(--survey-border);
    border-radius: 6px;
  }

  // 容器与底图等大，热区的百分比坐标才能与底图对齐
  &__stage {
    position: relative;
    width: fit-content;
    max-width: 100%;
    isolation: isolate;

    &.is-failed {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
  }

  &__image {
    display: block;
    height: auto;
    max-width: 100%;
    user-select: none;
  }

  &__area {
    position: absolute;
    display: flex;
    overflow: hidden;
    cursor: pointer;
    background: rgb(255 255 255 / 20%);
    border: 2px solid rgb(255 255 255 / 90%);
    border-radius: 4px;
    outline: 1px solid rgb(0 0 0 / 35%);
    box-sizing: border-box;
    align-items: flex-end;
    -webkit-tap-highlight-color: transparent;

    &:hover:not(.is-disabled) {
      border-color: var(--survey-primary);
    }

    &:focus-within {
      outline: 2px solid var(--survey-primary);
    }

    &.is-active {
      background: color-mix(in srgb, var(--survey-primary) 35%, transparent);
      border-color: var(--survey-primary);
    }

    &.is-disabled {
      cursor: not-allowed;
    }

    &.is-disabled:not(.is-active) {
      background: rgb(0 0 0 / 35%);
    }
  }

  // 视觉上隐藏，保留键盘操作与读屏
  &__input {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    opacity: 0;
  }

  &__label {
    max-width: 100%;
    padding: 0 6px;
    overflow: hidden;
    font-size: 12px;
    line-height: 20px;
    color: #fff;
    text-overflow: ellipsis;
    white-space: nowrap;
    background: rgb(0 0 0 / 60%);
    border-top-right-radius: 4px;
  }

  &__check {
    position: absolute;
    top: 0;
    right: 0;
    display: flex;
    width: 18px;
    height: 18px;
    color: #fff;
    background: var(--survey-primary);
    border-bottom-left-radius: 4px;
    align-items: center;
    justify-content: center;
  }

  &__stage.is-failed &__area {
    position: relative;
    min-height: 36px;
    padding-right: 20px;
    align-items: center;
  }

  &__stage.is-failed &__label {
    color: var(--survey-text);
    background: none;
  }
}
</style>
