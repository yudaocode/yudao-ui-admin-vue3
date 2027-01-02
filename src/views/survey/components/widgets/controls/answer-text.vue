<!-- 只读回看时的答案文本，未作答时给出提示 -->
<script lang="ts" setup>
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

defineOptions({ name: 'SurveyAnswerText' })

defineProps<{
  text?: string // 答案文本
}>()

const t = useSurveyText()
</script>

<template>
  <div class="answer-text" :class="{ 'is-empty': !text }">{{ text || t('unanswered') }}</div>
</template>

<style lang="scss" scoped>
.answer-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;

  &.is-empty {
    color: var(--survey-text-secondary);
  }
}
</style>
