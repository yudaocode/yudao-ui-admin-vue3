<!-- 指标卡片 -->
<script lang="ts" setup>
import type { MetricItem } from '../utils'

defineOptions({ name: 'SurveyDataMetricCards' })
defineProps<{
  items: MetricItem[]
}>()
</script>

<template>
  <div class="metric-grid">
    <component
      :is="item.onClick ? 'button' : 'div'"
      v-for="item in items"
      :key="item.label"
      :type="item.onClick ? 'button' : undefined"
      class="metric-card"
      :class="{ 'is-clickable': item.onClick }"
      @click="item.onClick?.()"
    >
      <span class="flex items-center gap-4px text-13px text-[var(--el-text-color-secondary)]">
        {{ item.label }}
        <ElTooltip v-if="item.tip" :content="item.tip" placement="top">
          <Icon icon="ep:question-filled" :size="14" />
        </ElTooltip>
      </span>
      <span class="truncate text-22px font-600" :title="item.value">{{ item.value }}</span>
    </component>
  </div>
</template>

<style lang="scss" scoped>
.metric-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
}

.metric-card {
  display: flex;
  min-width: 0;
  min-height: 78px;
  padding: 12px 16px;
  color: var(--el-text-color-primary);
  text-align: left;
  background: var(--el-fill-color-lighter);
  border: 1px solid transparent;
  border-radius: 4px;
  flex-direction: column;
  justify-content: space-between;

  &.is-clickable {
    cursor: pointer;

    &:hover,
    &:focus-visible {
      border-color: var(--el-color-primary);
    }
  }
}
</style>
