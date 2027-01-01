<!-- 版式节点：图文说明、图片轮播与分页符 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'

import { getProp, toText } from '../schema'
import { useRenderContext } from './context'
import ImageCarousel from './controls/image-carousel.vue'
import { vSurveyHtml } from './survey-html'

defineOptions({ name: 'SurveyStatic' })

const props = defineProps<SurveyWidgetProps>()

const { renderHtml } = useRenderContext()

const title = computed(() => renderHtml(props.question.title))
const content = computed(() => renderHtml(toText(getProp(props.question, 'content'))))
const divider = computed(() => getProp(props.question, 'divider') === true)
</script>

<template>
  <div v-if="question.type === SurveyQuestionTypeEnum.PAGE_BREAK" class="survey-static__break"
    >分页符</div
  >
  <div v-else class="survey-static">
    <div v-if="title" v-survey-html="title" class="survey-static__title"></div>
    <ImageCarousel
      v-if="question.type === SurveyQuestionTypeEnum.CAROUSEL"
      :question="question"
      :readonly="readonly"
    />
    <template v-else>
      <div v-if="content" v-survey-html="content" class="survey-static__content"></div>
      <hr v-if="divider" class="survey-static__divider" />
    </template>
  </div>
</template>

<style lang="scss" scoped>
.survey-static {
  overflow-wrap: anywhere;

  &__title {
    margin-bottom: 8px;
    font-size: 16px;
    font-weight: 600;
  }

  &__content :deep(img) {
    height: auto;
    max-width: 100%;
  }

  &__content :deep(table) {
    display: block;
    max-width: 100%;
    overflow-x: auto;
  }

  &__divider {
    height: 1px;
    margin: 16px 0 0;
    background: var(--survey-border);
    border: 0;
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
}
</style>
