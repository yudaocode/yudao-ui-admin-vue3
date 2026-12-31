<!-- 居中面板：状态提示、门禁与结果页共用 -->
<script lang="ts" setup>
defineOptions({ name: 'SurveyPanel' })

defineProps<{
  description?: string // 说明，纯文本
  icon?: string // 图标
  title: string // 标题
}>()
</script>

<template>
  <div class="survey-panel">
    <div class="survey-panel__box">
      <slot name="cover"></slot>
      <Icon v-if="icon" :icon="icon" :size="48" class="survey-panel__icon" />
      <h1 class="survey-panel__title">{{ title }}</h1>
      <div v-if="description" class="survey-panel__description">{{ description }}</div>
      <slot></slot>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.survey-panel {
  display: flex;
  min-height: 100%;
  padding: 32px 16px;
  box-sizing: border-box;
  align-items: center;
  justify-content: center;

  &__box {
    width: 100%;
    max-width: 560px;
    padding: 32px;
    text-align: center;
    background: var(--survey-surface);
    border-radius: 8px;
    box-sizing: border-box;
  }

  &__icon {
    margin-bottom: 12px;
    color: var(--survey-primary);
  }

  &__title {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  &__description {
    margin-top: 8px;
    color: var(--survey-text-secondary);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
}

@media (width <= 640px) {
  .survey-panel {
    padding: 0;
    align-items: stretch;

    &__box {
      max-width: none;
      padding: 32px 16px;
      border-radius: 0;
    }
  }
}
</style>
