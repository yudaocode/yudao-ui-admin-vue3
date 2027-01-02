<!-- 画布中的题目：选中后就地编辑标题与选项；只接收自身数据，其它题目变化时不重新渲染 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'
import type { SurveyCheckItem } from '@/views/survey/components/schema'

import { toPlainText } from '@/utils'
import { SurveyOptionSourceEnum, SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  createSchema,
  getNestedKeys,
  getQuestionTypeMeta,
  isAnswerable,
  isChoiceType,
  isDynamicOption
} from '@/views/survey/components/schema'
import { SurveyQuestionView, vSurveyHtml } from '@/views/survey/components/widgets'

import PlainInput from '../common/plain-input.vue'
import { useDesigner } from '../composables/use-designer'
import { useDictTypes } from '../composables/use-dict-types'
import { useContentEditor, useRichText } from '../composables/use-rich-text'
import QuestionOptions from '../settings/question-options.vue'
import { isRequiredSupported, isRichText, patchObject } from '../utils'

defineOptions({ name: 'SurveyDesignerCanvasQuestion' })

const props = defineProps<{
  question: SurveyQuestion // 题目
  number?: number // 题号，版式节点没有
  selected?: boolean // 是否选中
  level?: SurveyCheckItem['level'] // 最高的问题级别
  showNumber?: boolean // 是否显示题号
  showTypeLabel?: boolean // 是否显示题型
  showDescription?: boolean // 是否显示说明
  pageText?: string // 分页符的页码提示
}>()

const MAX_PREVIEW_OPTIONS = 20 // 动态选项在画布中最多预览的个数，避免题目过长
const WIDGET_SCHEMA = createSchema() // 题型组件只读取题目，固定的空问卷可以避免整份内容变化时重新渲染

const { copyQuestion, editQuestion, removeQuestions, select, updateQuestion } = useDesigner()
const openRichText = useRichText()
const openContentEditor = useContentEditor()
const { dictTypeNames, loadDictTypes } = useDictTypes()

const titleRef = ref<InstanceType<typeof PlainInput>>()
const answerable = computed(() => isAnswerable(props.question.type))
const meta = computed(() => getQuestionTypeMeta(props.question.type))
const dynamic = computed(() => isDynamicOption(props.question))
const inlineOptions = computed(
  () =>
    !dynamic.value &&
    props.question.type !== SurveyQuestionTypeEnum.IMAGE_HOTSPOT &&
    (isChoiceType(props.question.type) ||
      props.question.type === SurveyQuestionTypeEnum.PROPORTION ||
      props.question.type === SurveyQuestionTypeEnum.SORT)
) // 图片热点的热区在属性面板中编辑，画布始终展示底图
const isDescription = computed(() => props.question.type === SurveyQuestionTypeEnum.DESCRIPTION)
const optionSources = computed(() => {
  const children = props.question.children ?? []
  const sources = dynamic.value ? [getSourceText(props.question)] : []
  return [
    ...sources,
    ...children
      .filter(isDynamicOption)
      .map((child) => `${toPlainText(child.title)} - ${getSourceText(child)}`)
  ]
}) // 动态选项的来源，含子表单的子题
const previewQuestion = computed(() => {
  const options = props.question.options ?? []
  return dynamic.value && options.length > MAX_PREVIEW_OPTIONS
    ? patchObject(props.question, { options: options.slice(0, MAX_PREVIEW_OPTIONS) })
    : props.question
})
const dictTypes = computed(() =>
  [props.question, ...(props.question.children ?? [])]
    .filter((item) => item.optionSource === SurveyOptionSourceEnum.DICT)
    .map((item) => item.optionDictType)
)

/** 获取动态选项的来源文案 */
function getSourceText({ optionDictType, options, optionSource }: SurveyQuestion): string {
  if (optionSource === SurveyOptionSourceEnum.DICT) {
    return `系统字典：${dictTypeNames.value.get(optionDictType ?? '') ?? optionDictType}`
  }
  return `动态接口：${getNestedKeys(options).length} 项`
}

/** 选中题目 */
function handleSelect() {
  if (!props.selected) {
    select(props.question.key)
  }
}

/** 点击标题：选中并聚焦标题输入框；带排版的标题在弹窗中编辑 */
async function handleTitle() {
  handleSelect()
  if (isRichText(props.question.title)) {
    handleRichTitle()
    return
  }
  await nextTick()
  titleRef.value?.focus()
}

/** 用富文本编辑标题 */
function handleRichTitle() {
  const { key, title } = props.question
  openRichText({
    title: '编辑标题',
    value: title,
    questionKey: key,
    onConfirm: (html) => updateQuestion(key, { title: html })
  })
}

/** 绑定系统字典时，加载字典名称 */
watch(dictTypes, (types) => types.forEach((type) => loadDictTypes(type)), { immediate: true })
</script>

<template>
  <div
    class="canvas-question"
    :class="{
      'is-selected': selected,
      'is-error': level === 'ERROR',
      'is-warn': level === 'WARN',
      'is-break': question.type === SurveyQuestionTypeEnum.PAGE_BREAK
    }"
    :data-canvas-key="question.key"
    @click="handleSelect"
  >
    <div v-if="question.type === SurveyQuestionTypeEnum.PAGE_BREAK" class="canvas-question__break">
      {{ pageText }}
    </div>
    <template v-else>
      <!-- 标题与说明 -->
      <div v-if="answerable" class="canvas-question__header">
        <span v-if="showNumber" class="flex-none font-600 tabular-nums">{{ number }}.</span>
        <div class="min-w-0 flex-1">
          <PlainInput
            v-if="selected && !isRichText(question.title)"
            ref="titleRef"
            :model-value="question.title"
            multiline
            placeholder="请输入标题"
            class="canvas-question__input"
            @update:model-value="(title) => updateQuestion(question.key, { title }, true)"
          />
          <div v-else class="canvas-question__title" @click.stop.prevent="handleTitle">
            <span v-survey-html="question.title || '（没有标题）'"></span>
            <span v-if="question.required" class="ml-4px text-[var(--el-color-danger)]">*</span>
            <span v-if="showTypeLabel" class="canvas-question__type">{{ meta?.name }}</span>
          </div>
          <div
            v-if="question.description && showDescription"
            v-survey-html="question.description"
            class="canvas-question__description"
            @click.prevent
          ></div>
        </div>
      </div>
      <!-- 选项来源 -->
      <div v-if="optionSources.length > 0" class="mb-8px flex flex-wrap items-center gap-6px">
        <ElTag v-for="(text, index) in optionSources" :key="index" size="small">{{ text }}</ElTag>
        <span
          v-if="previewQuestion !== question"
          class="text-12px text-[var(--survey-text-secondary)]"
        >
          画布仅预览前 {{ MAX_PREVIEW_OPTIONS }} 项
        </span>
      </div>
      <!-- 作答区 -->
      <QuestionOptions
        v-if="selected && inlineOptions"
        :question="question"
        inline
        @change="editQuestion"
      />
      <div v-else-if="answerable" class="pointer-events-none">
        <SurveyQuestionView
          :question="previewQuestion"
          :schema="WIDGET_SCHEMA"
          :show-header="false"
          mode="preview"
          disabled
        />
      </div>
      <!-- 图文说明第一次点击选中，再次点击才打开编辑；图片轮播在属性面板中编辑 -->
      <div
        v-else
        class="min-h-24px"
        :title="isDescription ? '选中后点击编辑' : undefined"
        @click="selected && isDescription && openContentEditor(question)"
      >
        <SurveyQuestionView
          class="pointer-events-none"
          :question="question"
          :schema="WIDGET_SCHEMA"
          mode="preview"
          disabled
        />
        <span
          v-if="isDescription && !toPlainText(question.title) && !question.props?.content"
          class="text-[var(--survey-text-secondary)]"
        >
          点击编辑图文内容
        </span>
      </div>
    </template>

    <!-- 操作 -->
    <div v-if="selected" class="canvas-question__actions" @click.stop>
      <div
        v-if="isRequiredSupported(question.type)"
        class="mr-4px flex items-center gap-4px text-12px text-[var(--survey-text-secondary)]"
      >
        必填
        <ElSwitch
          size="small"
          aria-label="必填"
          :model-value="!!question.required"
          @change="(value) => updateQuestion(question.key, { required: !!value })"
        />
      </div>
      <span class="canvas-question__handle" title="拖动排序">
        <Icon icon="ep:rank" />
      </span>
      <button type="button" title="复制" aria-label="复制" @click="copyQuestion(question.key)">
        <Icon icon="ep:copy-document" />
      </button>
      <button type="button" title="删除" aria-label="删除" @click="removeQuestions([question.key])">
        <Icon icon="ep:delete" />
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.canvas-question {
  position: relative;
  padding: 16px 40px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 4px;

  // 屏幕外的题目跳过布局与绘制，题目较多时保持流畅
  content-visibility: auto;
  contain-intrinsic-size: auto 140px;

  &:hover {
    border-color: var(--survey-border);
  }

  &.is-selected {
    padding-bottom: 48px;
    border-color: var(--survey-primary);
  }

  // 放在选中样式之后，选中时仍保留左侧的问题标记
  &.is-error {
    border-left-color: var(--el-color-danger);
  }

  &.is-warn {
    border-left-color: var(--el-color-warning);
  }

  &.is-break {
    padding-top: 10px;

    &:not(.is-selected) {
      padding-bottom: 10px;
    }
  }

  &__header {
    display: flex;
    margin-bottom: 14px;
    font-size: 16px;
    line-height: 1.6;
    gap: 6px;
  }

  &__title {
    font-weight: 600;
    cursor: text;
    overflow-wrap: anywhere;

    :deep(p) {
      display: inline;
      margin: 0;
    }

    :deep(img) {
      height: auto;
      max-width: 100%;
    }
  }

  &__input :deep(.el-textarea__inner) {
    padding: 0 4px;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.6;
  }

  &__type {
    padding: 0 6px;
    margin-left: 6px;
    font-size: 12px;
    font-weight: 400;
    color: var(--survey-text-secondary);
    border: 1px solid var(--survey-border);
    border-radius: 4px;
  }

  &__description {
    margin-top: 4px;
    font-size: 14px;
    color: var(--survey-text-secondary);
    overflow-wrap: anywhere;

    :deep(p) {
      margin: 0;
    }

    :deep(img) {
      height: auto;
      max-width: 100%;
    }
  }

  &__break {
    display: flex;
    font-size: 12px;
    color: var(--survey-text-secondary);
    align-items: center;
    gap: 12px;

    &::before,
    &::after {
      flex: 1;
      border-top: 1px dashed var(--survey-border);
      content: '';
    }
  }

  &__actions {
    position: absolute;
    right: 8px;
    bottom: 8px;
    display: flex;
    gap: 4px;

    button,
    span {
      display: inline-flex;
      width: 28px;
      height: 28px;
      padding: 0;
      color: var(--survey-text-secondary);
      cursor: pointer;
      background: none;
      border: 0;
      border-radius: 4px;
      align-items: center;
      justify-content: center;

      &:hover {
        color: var(--survey-primary);
      }
    }
  }

  &__handle {
    cursor: grab !important;
  }
}
</style>
