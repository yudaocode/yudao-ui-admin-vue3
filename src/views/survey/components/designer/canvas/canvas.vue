<!-- 画布：按问卷外观展示题目，支持拖入、排序与就地编辑 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'
import type { SurveyQuestionTypeMeta } from '@/views/survey/components/schema'

import VueDraggable from 'vuedraggable'

import {
  SurveyLogoPositionEnum,
  SurveyPaginationModeEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import {
  createRenderContext,
  getSurveyRootStyle,
  SURVEY_RENDER_CONTEXT,
  SurveyHeader,
  vSurveyHtml
} from '@/views/survey/components/widgets'

import { QUESTION_DRAG_GROUP, useDesigner } from '../composables/use-designer'
import { useRichText } from '../composables/use-rich-text'
import CanvasQuestion from './canvas-question.vue'

defineOptions({ name: 'SurveyDesignerCanvas' })

const props = defineProps<{
  mobile?: boolean // 是否按手机宽度显示
}>()

const DESCRIPTION_MAX_LENGTH = 1000 // 问卷说明的最大长度，含排版标签

const {
  activePage,
  addQuestion,
  checkLevels,
  currentPage,
  document: surveyDocument,
  introRequest,
  moveQuestion,
  numbers,
  questions,
  schema,
  scrollRequest,
  select,
  selectedKey,
  style,
  updateDocument,
  updateSchema
} = useDesigner()
const openRichText = useRichText()

const rootRef = shallowRef<HTMLElement>()
provide(
  SURVEY_RENDER_CONTEXT,
  createRenderContext({
    mode: () => 'preview',
    compact: () => !!props.mobile,
    popupContainer: rootRef
  })
)

const canvasQuestions = computed(() => currentPage.value?.questions ?? questions.value) // 只看某一页时不含其它页与分页符
const rootStyle = computed(() => getSurveyRootStyle(style.value))
const logoPosition = computed(() => style.value.logoPosition ?? SurveyLogoPositionEnum.HEADER_LEFT)
const pageTexts = computed(() => {
  const breaks = questions.value.filter(
    (question) => question.type === SurveyQuestionTypeEnum.PAGE_BREAK
  )
  const paged = style.value.paginationMode === SurveyPaginationModeEnum.PAGE
  return new Map(
    breaks.map((question, index) => [
      question.key,
      paged
        ? `第 ${index + 1} 页结束，共 ${breaks.length + 1} 页`
        : '分页符（当前分页方式下不生效）'
    ])
  )
}) // 分页符 → 页码提示

/** 拖入题型或拖动排序；列表由设计器状态驱动，取消时恢复原顺序 */
function handleChange(event: {
  added?: { element: SurveyQuestionTypeMeta; newIndex: number }
  moved?: { element: SurveyQuestion; newIndex: number }
}) {
  const startIndex = currentPage.value?.startIndex ?? 0 // 画布中的下标加上它，为全部题目中的下标
  if (event.added) {
    addQuestion(event.added.element.type, startIndex + event.added.newIndex)
  } else if (event.moved) {
    moveQuestion(event.moved.element.key, startIndex + event.moved.newIndex)
  }
}

/** 标题不能换行；输入法选词时放行回车 */
function handleTitleEnter(event: Event | KeyboardEvent) {
  const { isComposing, keyCode } = event as KeyboardEvent
  if (!isComposing && keyCode !== 229) {
    event.preventDefault()
  }
}

/** 编辑问卷说明 */
function handleDescription() {
  openRichText({
    title: '编辑问卷说明',
    value: surveyDocument.value.description,
    maxLength: DESCRIPTION_MAX_LENGTH,
    onConfirm: (description) => updateDocument({ description })
  })
}

/** 编辑欢迎语 */
function handleWelcome() {
  openRichText({
    title: '编辑欢迎语',
    value: schema.value.welcome,
    onConfirm: (welcome) => updateSchema({ welcome: welcome || undefined })
  })
}

/** 切换页或定位问卷标题后回到顶部；需要定位题目时，随后再滚动到题目 */
watch([activePage, introRequest], () => rootRef.value?.scrollTo({ top: 0 }), { flush: 'post' })

/** 滚动到题目 */
watch(
  scrollRequest,
  async (request) => {
    if (!request) {
      return
    }
    await nextTick()
    const elements = rootRef.value?.querySelectorAll<HTMLElement>('[data-canvas-key]') ?? []
    const element = Array.from(elements).find((item) => item.dataset.canvasKey === request.key)
    element?.scrollIntoView({ block: 'nearest' })
  },
  { flush: 'post' }
)
</script>

<template>
  <div
    ref="rootRef"
    class="survey-canvas"
    :class="{ 'is-mobile': mobile }"
    :style="rootStyle"
    @click.self="select(undefined)"
  >
    <div class="survey-canvas__paper">
      <SurveyHeader :schema="schema" />
      <!-- 问卷标题、说明与欢迎语，填写时只在第 1 页显示 -->
      <div v-if="!activePage" class="survey-canvas__intro" @click="select(undefined)">
        <img
          v-if="style.logoUrl && logoPosition === SurveyLogoPositionEnum.TITLE_TOP"
          :src="style.logoUrl"
          alt="LOGO"
          class="mx-auto mb-16px block max-h-56px max-w-200px"
        />
        <ElInput
          :model-value="surveyDocument.title"
          type="textarea"
          autosize
          resize="none"
          maxlength="200"
          placeholder="请输入问卷标题"
          aria-label="问卷标题"
          class="survey-canvas__title"
          @keydown.enter="handleTitleEnter"
          @update:model-value="(title) => updateDocument({ title: title.replace(/[\r\n]+/g, ' ') })"
        />
        <!-- 富文本含段落、列表与表格，不能放在 button 内 -->
        <div
          role="button"
          tabindex="0"
          class="survey-canvas__text"
          @click.prevent="handleDescription"
          @keydown.enter.prevent="handleDescription"
          @keydown.space.prevent="handleDescription"
        >
          <div v-if="surveyDocument.description" v-survey-html="surveyDocument.description"></div>
          <span v-else class="survey-canvas__hint">添加问卷说明</span>
        </div>
        <div
          role="button"
          tabindex="0"
          class="survey-canvas__text"
          @click.prevent="handleWelcome"
          @keydown.enter.prevent="handleWelcome"
          @keydown.space.prevent="handleWelcome"
        >
          <div v-if="schema.welcome" v-survey-html="schema.welcome"></div>
          <span v-else class="survey-canvas__hint">添加欢迎语</span>
        </div>
      </div>
      <!-- 题目 -->
      <VueDraggable
        :model-value="canvasQuestions"
        item-key="key"
        :group="QUESTION_DRAG_GROUP"
        handle=".canvas-question__handle"
        :animation="150"
        class="survey-canvas__list"
        :class="{ 'is-empty': canvasQuestions.length === 0 }"
        @change="handleChange"
      >
        <template #item="{ element }: { element: SurveyQuestion }">
          <CanvasQuestion
            :question="element"
            :number="numbers.get(element.key)"
            :selected="element.key === selectedKey"
            :level="checkLevels.get(element.key)"
            :show-number="style.showNumber"
            :show-type-label="style.showTypeLabel"
            :show-description="style.showDescription"
            :page-text="pageTexts.get(element.key)"
          />
        </template>
      </VueDraggable>
      <div
        v-if="style.footerText || (style.logoUrl && logoPosition === SurveyLogoPositionEnum.FOOTER)"
        class="survey-canvas__footer"
      >
        <img
          v-if="style.logoUrl && logoPosition === SurveyLogoPositionEnum.FOOTER"
          :src="style.logoUrl"
          alt="LOGO"
          class="mx-auto mb-8px block max-h-40px max-w-160px"
        />
        {{ style.footerText }}
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.survey-canvas {
  height: 100%;
  padding: 24px 16px 40px;
  overflow-y: auto;
  color: var(--survey-text);
  background-attachment: var(--survey-bg-attachment);
  background-color: var(--survey-bg);
  background-image: var(--survey-bg-image);
  background-position: center top;
  background-repeat: var(--survey-bg-repeat);
  background-size: var(--survey-bg-size);
  box-sizing: border-box;

  &__paper {
    max-width: 760px;
    padding-bottom: 16px;
    margin: 0 auto;
    background: var(--survey-surface);
    border-radius: 8px;
  }

  &__intro {
    padding: 24px 40px 8px;
  }

  &__title :deep(.el-textarea__inner) {
    padding: 4px;
    font-size: 24px;
    font-weight: 600;
    line-height: 1.4;
    text-align: center;
    box-shadow: none;

    &:hover,
    &:focus {
      box-shadow: 0 0 0 1px var(--survey-primary) inset;
    }
  }

  &__text {
    display: block;
    width: 100%;
    padding: 6px 4px;
    margin-top: 4px;
    font-size: 14px;
    line-height: 1.6;
    color: var(--survey-text-secondary);
    text-align: left;
    cursor: text;
    background: none;
    border: 1px solid transparent;
    border-radius: 4px;
    overflow-wrap: anywhere;

    &:hover {
      border-color: var(--survey-border);
    }

    :deep(img) {
      height: auto;
      max-width: 100%;
    }
  }

  &__hint {
    display: block;
    text-align: center;
    opacity: 0.7;
  }

  &__list {
    min-height: 160px;

    &.is-empty::before {
      display: block;
      padding: 56px 16px;
      margin: 0 40px;
      color: var(--survey-text-secondary);
      text-align: center;
      border: 1px dashed var(--survey-border);
      border-radius: 4px;
      content: '点击左侧题型，或把题型拖到这里';
    }

    // 从题型面板拖入时的占位
    :deep(.palette-item) {
      display: flex;
      height: 40px;
      padding: 0 16px;
      margin: 8px 40px;
      color: var(--survey-primary);
      border: 1px dashed var(--survey-primary);
      border-radius: 4px;
      align-items: center;
      gap: 6px;
    }
  }

  &__footer {
    padding: 16px 40px 8px;
    font-size: 12px;
    color: var(--survey-text-secondary);
    text-align: center;
  }

  // 手机上不支持固定背景，改为随内容滚动
  &.is-mobile {
    background-attachment: scroll;
  }

  &.is-mobile &__paper {
    max-width: 375px;
  }

  &.is-mobile &__intro {
    padding: 16px 16px 8px;
  }

  &.is-mobile &__title :deep(.el-textarea__inner) {
    font-size: 20px;
  }

  &.is-mobile :deep(.canvas-question) {
    padding-right: 16px;
    padding-left: 16px;
  }
}
</style>
