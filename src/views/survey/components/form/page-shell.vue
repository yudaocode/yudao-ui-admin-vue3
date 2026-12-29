<!-- 填写页外壳：全局样式禁止 body 滚动，由外壳提供滚动容器与主题变量 -->
<script lang="ts" setup>
import type { SurveyStyleConfig } from '@/api/survey/types'

import { createDefaultStyle } from '@/views/survey/components/schema'
import { getSurveyRootStyle } from '@/views/survey/components/widgets'

defineOptions({ name: 'SurveyPageShell' })

const props = defineProps<{
  embedded?: boolean // 是否嵌在后台页面中，高度跟随父元素
  surveyStyle?: SurveyStyleConfig | null // 问卷外观，缺省使用默认主题
}>()

const rootStyle = computed(() =>
  getSurveyRootStyle({ ...createDefaultStyle(props.surveyStyle?.theme), ...props.surveyStyle })
)
</script>

<template>
  <div class="page-shell" :class="{ 'is-embedded': embedded }" :style="rootStyle">
    <slot></slot>
  </div>
</template>

<style lang="scss" scoped>
.page-shell {
  height: 100vh;
  height: 100dvh;
  overflow: hidden auto;
  font-size: 14px;
  line-height: 1.6;
  color: var(--survey-text);
  background-color: var(--survey-bg);
  overscroll-behavior: contain;

  &.is-embedded {
    height: 100%;
    border-radius: 4px;
  }
}

@media print {
  // 取消滚动容器，内容超过一页时完整打印
  .page-shell:not(.is-embedded) {
    height: auto;
    overflow: visible;
  }
}
</style>

<style lang="scss">
@media print {
  // 全局样式固定了页面高度并隐藏溢出，只在独立填写页打印时放开
  html:has(.page-shell:not(.is-embedded)),
  body:has(.page-shell:not(.is-embedded)) {
    height: auto;
    overflow: visible;
  }
}
</style>
