<!-- 投票结果 -->
<script lang="ts" setup>
import type { SurveyQuestionStatRespVO } from '@/api/survey/statistics'

import { toPlainText } from '@/utils'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

defineOptions({ name: 'SurveyVoteResult' })

const props = defineProps<{
  votes: SurveyQuestionStatRespVO[] // 各题的选项分布
}>()

const t = useSurveyText()

const questions = computed(() => props.votes.filter((question) => question.options?.length))

/** 格式化占比，入参为 0 至 1 */
function formatRate(rate: number): string {
  return `${Math.round(rate * 1000) / 10}%`
}
</script>

<template>
  <div class="vote-result">
    <div v-for="question in questions" :key="question.questionKey" class="vote-result__question">
      <div class="vote-result__title">{{ toPlainText(question.title) }}</div>
      <div class="vote-result__count">{{ t('participants', { count: question.answerCount }) }}</div>
      <div v-for="option in question.options" :key="option.key" class="vote-result__option">
        <div class="vote-result__label">
          <span>{{ toPlainText(option.label) }}</span>
          <span class="vote-result__value"
            >{{ t('voteCount', { count: option.count }) }}{{ t('comma')
            }}{{ formatRate(option.rate) }}</span
          >
        </div>
        <div class="vote-result__track">
          <div class="vote-result__bar" :style="{ width: formatRate(option.rate) }"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.vote-result {
  text-align: left;

  &__question {
    margin-top: 24px;
  }

  &__title {
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  &__count {
    font-size: 12px;
    color: var(--survey-text-secondary);
  }

  &__option {
    margin-top: 10px;
  }

  &__label {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    overflow-wrap: anywhere;
  }

  &__value {
    font-variant-numeric: tabular-nums;
    color: var(--survey-text-secondary);
    white-space: nowrap;
  }

  &__track {
    height: 8px;
    margin-top: 4px;
    overflow: hidden;
    background: var(--survey-border);
    border-radius: 4px;
  }

  &__bar {
    height: 100%;
    background: var(--survey-primary);
  }
}

@media print {
  .vote-result {
    &__option {
      break-inside: avoid;
    }

    // 浏览器默认不打印背景色，占比条需要保留
    &__track,
    &__bar {
      print-color-adjust: exact;
    }
  }
}
</style>
