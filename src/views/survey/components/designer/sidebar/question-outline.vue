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

/** 获取条目的颜色；分页符始终用次要文字颜色 */
function getItemClass(question: SurveyQuestion) {
  const active = question.key === selectedKey.value
  const activeColor = active
    ? 'text-[var(--el-color-primary)]'
    : 'text-[var(--el-text-color-regular)]'
  return [
    question.type === SurveyQuestionTypeEnum.PAGE_BREAK
      ? 'text-[var(--el-text-color-secondary)]'
      : activeColor,
    active
      ? 'bg-[var(--el-color-primary-light-9)]'
      : 'bg-transparent hover:bg-[var(--el-fill-color-light)]'
  ]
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
          class="h-32px w-full flex cursor-pointer items-center gap-6px border-0 rounded-4px px-8px text-left text-13px"
          :class="getItemClass(element)"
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
            class="h-6px w-6px flex-none rounded-full"
            :class="
              checkLevels.get(element.key) === 'ERROR'
                ? 'bg-[var(--el-color-danger)]'
                : 'bg-[var(--el-color-warning)]'
            "
            :title="checkLevels.get(element.key) === 'ERROR' ? '有错误' : '有提醒'"
          ></span>
        </button>
      </template>
    </VueDraggable>
    <ElEmpty v-if="questions.length === 0" :image-size="60" description="还没有题目" />
  </ElScrollbar>
</template>
