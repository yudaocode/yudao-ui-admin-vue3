<!-- 答题卡 -->
<script lang="ts" setup>
// TODO @AI：card？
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

/** 题号的朗读文字 */
function getAriaLabel(question: ExamPortalAnswerEnterQuestionRespVO) {
  const flagged = props.answers[question.id]?.flagged ? '，已标记' : ''
  return `第 ${question.sort} 题，${isAnswered(question.id) ? '已答' : '未答'}${flagged}`
}
</script>

<template>
  <div class="answer-card">
    <div class="mb-12px flex flex-wrap gap-12px text-12px text-[var(--el-text-color-secondary)]">
      <span class="answer-card__legend"><i class="is-answered"></i>已答</span>
      <span class="answer-card__legend"><i></i>未答</span>
      <span class="answer-card__legend"><i class="is-flagged"></i>标记</span>
    </div>
    <div v-for="group in groups" :key="group.key" class="mb-16px">
      <div class="mb-8px font-bold">{{ group.title }}</div>
      <div class="answer-card__grid">
        <button
          v-for="question in group.questions"
          :key="question.id"
          type="button"
          class="answer-card__item"
          :class="{
            'is-answered': isAnswered(question.id),
            'is-flagged': answers[question.id]?.flagged,
            'is-current': question.id === currentId
          }"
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

<style lang="scss" scoped>
.answer-card {
  &__legend {
    display: inline-flex;
    gap: 4px;
    align-items: center;

    i {
      width: 12px;
      height: 12px;
      border: 1px solid var(--el-border-color);
      border-radius: 2px;
    }

    i.is-answered {
      background-color: var(--el-color-primary);
      border-color: var(--el-color-primary);
    }

    i.is-flagged {
      border: 2px solid var(--el-color-warning);
    }
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(36px, 1fr));
    gap: 8px;
  }

  &__item {
    height: 36px;
    color: var(--el-text-color-regular);
    cursor: pointer;
    background-color: var(--el-bg-color);
    border: 1px solid var(--el-border-color);
    border-radius: 4px;

    &:hover,
    &:focus-visible {
      border-color: var(--el-color-primary);
      outline: none;
    }

    &.is-answered {
      color: var(--el-color-white);
      background-color: var(--el-color-primary);
      border-color: var(--el-color-primary);
    }

    &.is-flagged {
      border: 2px solid var(--el-color-warning);
    }

    &.is-current {
      box-shadow: 0 0 0 2px var(--el-color-primary-light-5);
    }
  }
}
</style>
