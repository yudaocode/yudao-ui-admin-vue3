<!-- 刷题头部：题库、模式、本次统计与进度 -->
<script lang="ts" setup>
defineOptions({ name: 'ExamPracticeHeader' })

defineProps<{
  documentVisible: boolean // 是否展示参考资料入口；练习全部错题、全部收藏的试题时没有题库
  fullscreen: boolean // 是否专注模式
  index: number // 当前位置
  modeName: string // 刷题模式名称
  summary: string // 本次统计
  title?: string // 题库名称，或全部错题、全部收藏；刷题会话未加载时为空
  total: number // 试题总数
}>()

const emit = defineEmits<{ close: []; document: []; toggleCard: []; toggleFullscreen: [] }>()
</script>

<template>
  <div class="flex flex-wrap items-center gap-12px">
    <span v-if="title" class="text-16px font-bold">{{ title }}</span>
    <ElTag>{{ modeName }}</ElTag>
    <span class="text-[var(--el-text-color-secondary)]">本次{{ summary }}</span>
    <div class="ml-auto">
      <ElButton :disabled="total === 0" @click="emit('toggleCard')">答题卡</ElButton>
      <ElButton v-if="documentVisible" @click="emit('document')">参考资料</ElButton>
      <ElButton @click="emit('toggleFullscreen')">
        {{ fullscreen ? '退出专注' : '专注模式' }}
      </ElButton>
      <ElButton @click="emit('close')">结束刷题</ElButton>
    </div>
  </div>
  <ElProgress
    v-if="total > 0"
    :percentage="Math.round(((index + 1) / total) * 100)"
    class="mt-12px"
  >
    {{ index + 1 }} / {{ total }}
  </ElProgress>
</template>
