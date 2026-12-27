<!-- 只读回看时的答案文本，未作答时给出提示 -->
<script lang="ts" setup>
defineOptions({ name: 'SurveyAnswerText' })

defineProps<{
  text?: string // 答案文本
}>()
</script>

<template>
  <div class="answer-text" :class="{ 'is-empty': !text }">{{ text || '未作答' }}</div>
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
