<!-- 答题卡 -->
<script lang="ts" setup>
// TODO DONE @AI：card？；已重命名为 modules/card.vue，目录已表达归属，不再重复 answer 前缀
import type { AnswerDraft } from './use-answer-queue'

import type {
  ExamPortalAnswerEnterQuestionRespVO,
  ExamPortalAnswerEnterSectionRespVO
} from '@/api/exam/portal/answer'

defineOptions({ name: 'ExamAnswerCard' })

const props = defineProps<{
  sections: ExamPortalAnswerEnterSectionRespVO[] // 大题列表
  questions: ExamPortalAnswerEnterQuestionRespVO[] // 试题列表
  answers: Record<number, AnswerDraft> // 试题编号与作答的映射
  currentId?: number // 当前试题编号
}>()
const emit = defineEmits<{ select: [id: number] }>()

const groups = computed(() =>
  props.sections
    .map((section) => ({
      ...section,
      questions: props.questions.filter((question) => question.sectionKey === section.key)
    }))
    .filter((section) => section.questions.length > 0)
)

/** 是否已作答 */
function isAnswered(id: number) {
  return (props.answers[id]?.userAnswer.length ?? 0) > 0
}

/** 题号按钮的样式：已答填充主色，标记加粗警告色边框，当前题加外发光 */
function getItemClass(question: ExamPortalAnswerEnterQuestionRespVO) {
  const answered = isAnswered(question.id)
  const classes = [
    answered
      ? 'bg-[var(--el-color-primary)] text-[var(--el-color-white)]'
      : 'bg-[var(--el-bg-color)] text-[var(--el-text-color-regular)]'
  ]
  if (props.answers[question.id]?.flagged) {
    classes.push('border-2px border-[var(--el-color-warning)]')
  } else if (answered) {
    classes.push('border border-[var(--el-color-primary)]')
  } else {
    classes.push(
      'border border-[var(--el-border-color)] focus-visible:border-[var(--el-color-primary)] hover:border-[var(--el-color-primary)]'
    )
  }
  if (question.id === props.currentId) {
    classes.push('shadow-[0_0_0_2px_var(--el-color-primary-light-5)]')
  }
  return classes
}

/** 题号的朗读文字 */
function getAriaLabel(question: ExamPortalAnswerEnterQuestionRespVO) {
  const flagged = props.answers[question.id]?.flagged ? '，已标记' : ''
  return `第 ${question.sort} 题，${isAnswered(question.id) ? '已答' : '未答'}${flagged}`
}
</script>

<template>
  <div>
    <div class="mb-12px flex flex-wrap gap-12px text-12px text-[var(--el-text-color-secondary)]">
      <span class="inline-flex items-center gap-4px">
        <i
          class="h-12px w-12px border border-[var(--el-color-primary)] rounded-2px border-solid bg-[var(--el-color-primary)]"
        ></i>
        已答
      </span>
      <span class="inline-flex items-center gap-4px">
        <i
          class="h-12px w-12px border border-[var(--el-border-color)] rounded-2px border-solid"
        ></i>
        未答
      </span>
      <span class="inline-flex items-center gap-4px">
        <i
          class="h-12px w-12px border-2px border-[var(--el-color-warning)] rounded-2px border-solid"
        ></i>
        标记
      </span>
    </div>
    <div v-for="group in groups" :key="group.key" class="mb-16px">
      <div class="mb-8px font-bold">{{ group.title }}</div>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(36px,1fr))] gap-8px">
        <button
          v-for="question in group.questions"
          :key="question.id"
          type="button"
          class="h-36px cursor-pointer rounded-4px border-solid outline-none"
          :class="getItemClass(question)"
          :aria-current="question.id === currentId"
          :aria-label="getAriaLabel(question)"
          @click="emit('select', question.id)"
        >
          {{ question.sort }}
        </button>
      </div>
    </div>
  </div>
</template>
