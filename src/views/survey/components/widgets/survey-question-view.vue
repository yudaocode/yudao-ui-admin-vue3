<!-- 单题视图：题号、题干、说明、作答区与错误提示；渲染器与设计器画布共用 -->
<script lang="ts" setup>
import type {
  SurveyAnswers,
  SurveyAnswerValue,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/types'
import type { SurveyAnswerError, SurveyEvaluateResult } from '../schema'

import type { SurveyRendererMode } from './types'

import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'

import { getQuestionTypeMeta, isAnswerable, readKey, renderPiping } from '../schema'
import { createRenderContext, SURVEY_RENDER_CONTEXT } from './context'
import { getSurveyWidget } from './registry'
import { vSurveyHtml } from './survey-html'
import { getSurveyRootStyle } from './theme-vars'

defineOptions({ name: 'SurveyQuestionView' })

const props = withDefaults(
  defineProps<{
    question: SurveyQuestion // 题目
    schema: SurveySchema // 问卷内容
    mode?: SurveyRendererMode // 渲染模式
    modelValue?: SurveyAnswerValue // 本题答案
    disabled?: boolean // 是否不可作答
    showHeader?: boolean // 是否展示题干与说明，设计器内联编辑题干时关闭
    number?: number // 题号，缺省时按可答题顺序计算
    answers?: SurveyAnswers // 全卷答案；缺省时原样展示 {{q_key}} 引用
    result?: SurveyEvaluateResult // 逻辑求值结果
    errors?: SurveyAnswerError[] // 校验错误
  }>(),
  { mode: 'preview', showHeader: true }
)

const emit = defineEmits<{ 'update:modelValue': [value: SurveyAnswerValue] }>()

const MAX_ERRORS = 3 // 单题最多展示的错误条数

const parentContext = inject(SURVEY_RENDER_CONTEXT, undefined)
const baseContext = parentContext ?? createRenderContext({ mode: () => props.mode })
const id = useId()

const answerable = computed(() => isAnswerable(props.question.type))
const widget = computed(() => getSurveyWidget(props.question.type))
const isStatic = computed(() => !answerable.value)
const isReadonly = computed(() => props.mode === 'readonly')
const typeName = computed(() => getQuestionTypeMeta(props.question.type)?.name)
const rootStyle = computed(() =>
  parentContext ? undefined : getSurveyRootStyle(props.schema.style)
)
const questionNumber = computed(() => {
  if (!props.schema.style.showNumber || !answerable.value) {
    return undefined
  }
  if (props.number !== undefined) {
    return props.number
  }
  const index = props.schema.questions
    .filter((item) => isAnswerable(item.type))
    .findIndex((item) => item.key === props.question.key)
  return index < 0 ? undefined : index + 1
})
const options = computed(() => {
  const keys = readKey(props.result?.options, props.question.key)
  const list = props.question.options ?? []
  return keys ? list.filter((option) => keys.includes(option.key)) : list
})
const rows = computed(() => {
  const keys = readKey(props.result?.rows, props.question.key)
  const list = props.question.rows ?? []
  return keys ? list.filter((row) => keys.includes(row.key)) : list
})
const formula = computed(() => readKey(props.result?.formulas, props.question.key))
const invalid = computed(() => (props.errors?.length ?? 0) > 0)
const messages = computed(() => {
  // 多项填空的逐空错误展示在各填空项下方，不重复汇总
  const isMultiBlank = props.question.type === SurveyQuestionTypeEnum.MULTI_BLANK
  const errors = (props.errors ?? []).filter((error) => !isMultiBlank || !error.columnKey)
  return [...new Set(errors.map((error) => error.message))]
})

/** 替换文案中的引用；没有答案来源时保留引用原文，便于设计器识别 */
function render(text: string | undefined): string {
  if (!props.answers) {
    return text ?? ''
  }
  return renderPiping(text, props.schema, props.answers, props.result, true, (code) =>
    baseContext.areaNames.value.get(code)
  )
}

provide(SURVEY_RENDER_CONTEXT, {
  ...baseContext,
  getWidget: getSurveyWidget,
  renderHtml: render,
  renderLabel: (label) => toPlainText(render(label))
})
</script>

<template>
  <div
    class="survey-question"
    :class="{
      'is-error': invalid,
      'is-compact': baseContext.compact.value,
      'is-readonly': isReadonly
    }"
    :style="rootStyle"
    :role="isStatic ? undefined : 'group'"
    :aria-labelledby="isStatic ? undefined : `${id}-title`"
    :aria-describedby="messages.length > 0 ? `${id}-error` : undefined"
    :data-question-key="question.key"
  >
    <div v-if="showHeader && !isStatic" class="survey-question__header">
      <span v-if="questionNumber !== undefined" class="survey-question__number">
        {{ questionNumber }}.
      </span>
      <div class="survey-question__heading">
        <div :id="`${id}-title`" class="survey-question__title">
          <span v-survey-html="render(question.title)" class="survey-question__text"></span>
          <span
            v-if="question.required"
            class="survey-question__required"
            :title="baseContext.t('required')"
          >
            <span aria-hidden="true">*</span>
            <span class="survey-question__sr">{{ baseContext.t('requiredSuffix') }}</span>
          </span>
          <span v-if="schema.style.showTypeLabel" class="survey-question__type">
            {{ typeName }}
          </span>
        </div>
        <div
          v-if="question.description && schema.style.showDescription"
          v-survey-html="render(question.description)"
          class="survey-question__description"
        ></div>
      </div>
    </div>
    <span v-else-if="!isStatic" :id="`${id}-title`" class="survey-question__sr">
      {{ toPlainText(render(question.title)) }}
    </span>
    <component
      :is="widget"
      v-if="widget"
      :question="question"
      :model-value="modelValue"
      :disabled="disabled || isReadonly"
      :readonly="isReadonly"
      :options="options"
      :rows="rows"
      :errors="errors"
      :label-id="`${id}-title`"
      :formula="formula"
      @update:model-value="emit('update:modelValue', $event)"
    />
    <div v-if="messages.length > 0" :id="`${id}-error`" class="survey-question__error" role="alert">
      <div v-for="message in messages.slice(0, MAX_ERRORS)" :key="message">{{ message }}</div>
      <div v-if="messages.length > MAX_ERRORS">
        {{ baseContext.t('moreErrors', { count: messages.length - MAX_ERRORS }) }}
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.survey-question {
  position: relative;
  color: var(--survey-text);
  overflow-wrap: anywhere;

  &__header {
    display: flex;
    margin-bottom: 14px;
    font-size: 16px;
    line-height: 1.6;
    gap: 6px;
  }

  &__number {
    flex: none;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  &__heading {
    min-width: 0;
    flex: 1;
  }

  &__title {
    font-weight: 600;
  }

  &__text :deep(p) {
    display: inline;
    margin: 0;
  }

  &__text :deep(img),
  &__description :deep(img) {
    height: auto;
    max-width: 100%;
  }

  &__required {
    margin-left: 4px;
    color: var(--el-color-danger);
  }

  &__type {
    display: inline-block;
    padding: 0 6px;
    margin-left: 6px;
    font-size: 12px;
    font-weight: 400;
    line-height: 20px;
    color: var(--survey-text-secondary);
    white-space: nowrap;
    border: 1px solid var(--survey-border);
    border-radius: 4px;
  }

  &__description {
    margin-top: 4px;
    font-size: 14px;
    color: var(--survey-text-secondary);

    :deep(p) {
      margin: 0;
    }
  }

  &__error {
    margin-top: 10px;
    font-size: 13px;
    line-height: 1.6;
    color: var(--el-color-danger);
  }

  &__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  // iOS 聚焦字号小于 16px 的输入框时会自动放大页面
  &.is-compact :deep(input),
  &.is-compact :deep(textarea) {
    font-size: 16px;
  }
}
</style>
