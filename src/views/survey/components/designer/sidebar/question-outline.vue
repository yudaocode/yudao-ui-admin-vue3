<!-- 题目大纲：定位与拖拽排序 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import VueDraggable from 'vuedraggable'

import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { getQuestionTypeMeta } from '@/views/survey/components/schema'

import { useDesigner } from '../composables/use-designer'

defineOptions({ name: 'SurveyDesignerQuestionOutline' })

const { checkLevels, moveQuestion, numbers, questions, select, selectedKey } = useDesigner()

/** 拖动排序；有冲突并取消时，题目顺序不变 */
function handleChange({ moved }: { moved?: { element: SurveyQuestion; newIndex: number } }) {
  if (moved) {
    moveQuestion(moved.element.key, moved.newIndex)
  }
}

/** 获取题目文案，没有标题时用题型名称 */
function getText(question: SurveyQuestion) {
  return (
    toPlainText(question.title) ||
    toPlainText(question.props?.content) ||
    getQuestionTypeMeta(question.type)?.name
  )
}
</script>

<template>
  <ElScrollbar class="h-full">
    <VueDraggable
      :model-value="questions"
      item-key="key"
      :animation="150"
      class="p-12px"
      @change="handleChange"
    >
      <template #item="{ element }: { element: SurveyQuestion }">
        <button
          type="button"
          class="outline-item"
          :class="{
            'is-active': element.key === selectedKey,
            'is-break': element.type === SurveyQuestionTypeEnum.PAGE_BREAK
          }"
          :title="getText(element)"
          @click="select(element.key, true)"
        >
          <Icon :icon="getQuestionTypeMeta(element.type)?.icon ?? ''" class="flex-none" />
          <span v-if="numbers.has(element.key)" class="tabular-nums">
            {{ numbers.get(element.key) }}.
          </span>
          <span class="min-w-0 flex-1 truncate">{{ getText(element) }}</span>
          <span
            v-if="checkLevels.has(element.key)"
            class="outline-item__level"
            :class="{ 'is-error': checkLevels.get(element.key) === 'ERROR' }"
            :title="checkLevels.get(element.key) === 'ERROR' ? '有错误' : '有提醒'"
          ></span>
        </button>
      </template>
    </VueDraggable>
    <ElEmpty v-if="questions.length === 0" :image-size="60" description="还没有题目" />
  </ElScrollbar>
</template>

<style lang="scss" scoped>
.outline-item {
  display: flex;
  width: 100%;
  height: 32px;
  padding: 0 8px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  text-align: left;
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: 4px;
  align-items: center;
  gap: 6px;

  &:hover {
    background: var(--el-fill-color-light);
  }

  &.is-active {
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
  }

  &.is-break {
    color: var(--el-text-color-secondary);
  }

  &__level {
    width: 6px;
    height: 6px;
    background: var(--el-color-warning);
    border-radius: 50%;
    flex: none;

    &.is-error {
      background: var(--el-color-danger);
    }
  }
}
</style>
