<!--
  大屏设计器的操作历史：列出撤销栈里的每一步（新的在上），当前一步高亮，已撤销的步骤置灰；
  点击任一步跳到该步（之前的可再撤销、之后的可再重做）。列表来自 utils/revoke.ts 的 list，跳转由设计器调用 goTo
-->
<script lang="ts" setup>
import type { HistoryItem } from '../utils'

import { Revoke } from '../utils'

defineOptions({ name: 'AjHistoryPanel' })

const props = withDefaults(
  defineProps<{
    items?: HistoryItem[]
  }>(),
  {
    items: () => []
  }
)
const emit = defineEmits<{ jump: [index: number] }>()

const max = Revoke.MAX
const reversed = computed(() => props.items.slice().reverse())

function pad(value: number) {
  return String(value).padStart(2, '0')
}

/** 格式化为时:分:秒 */
function formatTime(time: number) {
  const date = new Date(time)
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}
</script>

<template>
  <div class="w-280px">
    <div
      class="mb-6px flex items-center justify-between text-12px text-[var(--el-text-color-secondary)]"
    >
      <span>共 {{ items.length }} 步，最多保留 {{ max }} 步</span>
      <span>点击跳到该步</span>
    </div>
    <el-scrollbar max-height="360px">
      <div
        v-if="items.length === 0"
        class="py-16px text-center text-12px text-[var(--el-text-color-secondary)]"
      >
        暂无操作记录
      </div>
      <button
        v-for="item in reversed"
        :key="item.index"
        type="button"
        class="history-item w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px bg-transparent px-8px py-6px text-left text-12px"
        :class="{
          'is-current': item.state === 'current',
          'is-future': item.state === 'future'
        }"
        :aria-current="item.state === 'current' ? 'step' : undefined"
        :disabled="item.state === 'current'"
        @click="emit('jump', item.index)"
      >
        <span class="w-20px shrink-0 text-right text-[var(--el-text-color-placeholder)]">
          {{ item.index + 1 }}
        </span>
        <span class="min-w-0 flex-1 truncate" :title="item.label">{{ item.label }}</span>
        <span class="shrink-0 text-[var(--el-text-color-placeholder)]">
          {{ formatTime(item.time) }}
        </span>
      </button>
    </el-scrollbar>
  </div>
</template>

<style scoped lang="scss">
.history-item {
  color: var(--el-text-color-regular);

  &:hover:not(:disabled) {
    background-color: var(--el-fill-color-light);
  }

  &.is-current {
    font-weight: 600;
    color: var(--el-color-primary);
    cursor: default;
    background-color: var(--el-color-primary-light-9);
  }

  &.is-future {
    color: var(--el-text-color-placeholder);
    text-decoration: line-through;
  }
}
</style>
