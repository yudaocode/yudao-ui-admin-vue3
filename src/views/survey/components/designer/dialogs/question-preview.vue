<!-- 题目预览：列出导入或生成的题目，可移除不需要的 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { getQuestionTypeMeta } from '@/views/survey/components/schema'

import PlainInput from '../common/plain-input.vue'
import { getQuestionNumbers } from '../utils'

defineOptions({ name: 'SurveyDesignerQuestionPreview' })

defineProps<{
  editable?: boolean // 是否可以修改标题
}>()
const questions = defineModel<SurveyQuestion[]>({ required: true })

const numbers = computed(() => getQuestionNumbers(questions.value))

/** 获取题目文案；图文说明取正文，其余取标题 */
function getText({ type, title, props: questionProps }: SurveyQuestion): string {
  return type === SurveyQuestionTypeEnum.DESCRIPTION ? (questionProps?.content ?? '') : title
}

/** 修改题目文案 */
function handleText(question: SurveyQuestion, value: string) {
  const patch =
    question.type === SurveyQuestionTypeEnum.DESCRIPTION
      ? { props: { ...question.props, content: value } }
      : { title: value }
  questions.value = questions.value.map((item) =>
    item.key === question.key ? { ...item, ...patch } : item
  )
}

/** 获取题目内容摘要：选项、行列、填空项与子题 */
function getSummary(question: SurveyQuestion): string {
  const { options, rows, cols, blanks, children } = question
  const names = (items?: { label: string }[]) =>
    items
      ?.map((item) => toPlainText(item.label))
      .filter((name) => !!name)
      .join(' / ')
  const rowText = names(rows)
  const colText = names(cols)
  const parts = [
    names(options),
    rowText && `行：${rowText}`,
    colText && `列：${colText}`,
    names(blanks),
    children?.map((child) => toPlainText(child.title)).join(' / ')
  ]
  return parts.filter((part) => !!part).join('；')
}
</script>

<template>
  <div>
    <div
      v-for="question in questions"
      :key="question.key"
      class="flex gap-8px border-b border-[var(--el-border-color-lighter)] py-6px text-13px leading-20px"
    >
      <span
        class="w-24px flex-none text-right tabular-nums"
        :class="editable ? 'leading-32px' : ''"
      >
        {{ numbers.has(question.key) ? `${numbers.get(question.key)}.` : '' }}
      </span>
      <div class="min-w-0 flex-1 break-words">
        <div class="flex items-center gap-4px">
          <PlainInput
            v-if="editable && question.type !== SurveyQuestionTypeEnum.PAGE_BREAK"
            :model-value="getText(question)"
            placeholder="题目标题"
            class="min-w-0 flex-1"
            @update:model-value="(value) => handleText(question, value)"
          />
          <span v-else class="min-w-0">{{ toPlainText(getText(question)) }}</span>
          <span v-if="question.required" class="text-[var(--el-color-danger)]">*</span>
          <ElTag size="small" type="info">
            {{ getQuestionTypeMeta(question.type)?.name }}
          </ElTag>
        </div>
        <div v-if="getSummary(question)" class="text-[var(--el-text-color-secondary)]">
          {{ getSummary(question) }}
        </div>
      </div>
      <ElButton
        link
        title="移除此题"
        aria-label="移除此题"
        @click="questions = questions.filter((item) => item.key !== question.key)"
      >
        <Icon icon="ep:close" />
      </ElButton>
    </div>
    <ElEmpty v-if="questions.length === 0" :image-size="80" description="没有可以导入的题目" />
  </div>
</template>
