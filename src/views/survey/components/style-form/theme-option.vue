<!-- 主题选项：用主色与背景色示意 -->
<script lang="ts" setup>
import type { SurveyStyleConfig } from '@/api/survey/types'

defineOptions({ name: 'SurveyThemeOption' })

defineProps<{
  active?: boolean // 是否选中
  name: string // 主题名称
  theme: Pick<SurveyStyleConfig, 'backgroundColor' | 'primaryColor'> // 主题配色
}>()
</script>

<template>
  <button
    type="button"
    class="w-full flex flex-col cursor-pointer items-center gap-4px border rounded-4px border-solid bg-transparent p-4px text-12px text-[var(--el-text-color-regular)] leading-18px hover:border-[var(--el-color-primary)]"
    :class="active ? 'border-[var(--el-color-primary)]' : 'border-[var(--el-border-color-lighter)]'"
    :aria-pressed="active"
    :title="name"
  >
    <span
      class="h-32px w-full flex items-center justify-center rounded-2px"
      :style="{ background: theme.backgroundColor }"
    >
      <span class="h-8px w-1/2 rounded-4px" :style="{ background: theme.primaryColor }"></span>
    </span>
    <span class="w-full truncate text-center">{{ name }}</span>
  </button>
</template>
