<!-- 主题效果示意 -->
<script lang="ts" setup>
import type { SurveyStyleConfig } from '@/api/survey/types'

import { getThemeCssVars } from '@/views/survey/components/schema'

defineOptions({ name: 'SurveyThemeSample' })

const props = defineProps<{
  theme: SurveyStyleConfig // 主题外观
}>()

const sampleStyle = computed(() => ({
  ...getThemeCssVars(props.theme),
  backgroundImage: 'var(--survey-bg-image)',
  backgroundRepeat: 'var(--survey-bg-repeat)',
  backgroundSize: 'var(--survey-bg-size)'
}))
const headerStyle = {
  height: 'calc(var(--survey-header-height) * 0.3)', // 示意图约为填写页宽度的三成，高度等比缩小
  backgroundImage: 'var(--survey-header-image)'
}
</script>

<template>
  <div
    class="w-240px flex-none border border-[var(--el-border-color)] rounded-4px border-solid bg-[var(--survey-bg)] p-14px text-[var(--survey-text)]"
    :style="sampleStyle"
  >
    <div class="mb-10px h-4px bg-[var(--survey-border)]">
      <div class="h-full w-2/5 bg-[var(--survey-progress)]"></div>
    </div>
    <div
      v-if="theme.headerImage || theme.headerVideo"
      class="flex items-center justify-center rounded-t-4px bg-cover bg-center"
      :class="{ 'bg-black text-white': theme.headerVideo }"
      :style="headerStyle"
    >
      <Icon v-if="theme.headerVideo" icon="ep:video-play" :size="20" />
    </div>
    <div
      class="rounded-4px bg-[var(--survey-surface)] p-14px"
      :class="{ 'rounded-t-0': theme.headerImage || theme.headerVideo }"
    >
      <div class="text-15px font-600">示例问卷</div>
      <div class="mt-14px text-13px">1. 您对服务是否满意？</div>
      <div
        v-for="item in ['满意', '一般', '不满意']"
        :key="item"
        class="mt-6px border border-[var(--survey-border)] rounded-3px border-solid px-8px py-5px text-12px"
      >
        {{ item }}
      </div>
      <div
        class="mt-12px rounded-3px bg-[var(--survey-primary)] py-6px text-center text-13px text-[var(--survey-on-primary)]"
      >
        提交
      </div>
    </div>
  </div>
</template>
