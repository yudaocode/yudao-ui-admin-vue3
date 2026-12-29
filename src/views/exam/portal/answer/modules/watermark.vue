<!-- 考场防拍屏水印：平铺考生姓名、考试名称与当前时间 -->
<script lang="ts" setup>
import { useWindowSize } from '@vueuse/core'

defineOptions({ name: 'ExamAnswerWatermark' })

defineProps<{
  nickname?: string // 考生姓名
  examName?: string // 考试名称
  time: string // 当前时间，由考场的服务器时钟每秒更新
}>()

const CELL_WIDTH = 320 // 单个水印的宽度，单位：像素
const CELL_HEIGHT = 180 // 单个水印的高度，单位：像素

const { width, height } = useWindowSize()
const columnCount = computed(() => Math.ceil(width.value / CELL_WIDTH))
const rowCount = computed(() => Math.ceil(height.value / CELL_HEIGHT))
</script>

<template>
  <div
    aria-hidden="true"
    class="pointer-events-none fixed inset-0 z-1000 grid select-none content-start overflow-hidden text-15px leading-22px text-[rgba(128,128,128,0.14)] dark:text-[rgba(128,128,128,0.26)]"
    :style="{
      gridTemplateColumns: `repeat(${columnCount}, ${CELL_WIDTH}px)`,
      gridAutoRows: `${CELL_HEIGHT}px`
    }"
  >
    <div
      v-for="index in columnCount * rowCount"
      :key="index"
      class="flex flex-col items-center justify-center -rotate-25"
    >
      <span class="max-w-280px truncate">{{ nickname }} {{ examName }}</span>
      <span class="tabular-nums">{{ time }}</span>
    </div>
  </div>
</template>
