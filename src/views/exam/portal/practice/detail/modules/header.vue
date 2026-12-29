<!-- 刷题头部：题库、模式、本次统计与进度 -->
<script lang="ts" setup>
// TODO DONE @AI：header？；已重命名为 modules/header.vue，目录已表达归属，不再重复 practice 前缀
defineOptions({ name: 'ExamPracticeHeader' })

defineProps<{
  answered: number // 本次已答题数
  bankName?: string // 题库名称；为空表示全部错题
  fullscreen: boolean // 是否专注模式
  index: number // 当前位置
  loaded: boolean // 刷题会话是否已加载
  modeName: string // 刷题模式名称
  right: number // 本次答对题数
  total: number // 试题总数
}>()

const emit = defineEmits<{ close: []; toggleFullscreen: [] }>()
</script>

<template>
  <div class="flex flex-wrap items-center gap-12px">
    <span v-if="loaded" class="text-16px font-bold">{{ bankName || '全部错题' }}</span>
    <ElTag>{{ modeName }}</ElTag>
    <span class="text-[var(--el-text-color-secondary)]">
      本次已答 {{ answered }} 题，答对 {{ right }} 题
    </span>
    <div class="ml-auto">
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
