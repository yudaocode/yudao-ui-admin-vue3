<!-- 小色块：展示颜色选择题的色值；没有作答或格式不正确时不展示 -->
<script lang="ts" setup>
import { isSurveyColor } from '../../schema'

defineOptions({ name: 'SurveyColorSwatch' })

defineProps<{
  color?: string // 色值，格式为 #RRGGBB
}>()
</script>

<template>
  <span
    v-if="isSurveyColor(color)"
    class="inline-block h-14px w-14px shrink-0 border border-[var(--el-border-color)] rounded-2px border-solid align-[-2px]"
    :style="{ backgroundColor: color }"
    aria-hidden="true"
  ></span>
</template>
