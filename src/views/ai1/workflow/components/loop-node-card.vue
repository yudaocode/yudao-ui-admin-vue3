<!-- AI 工作流：画布上的循环容器。体内节点是它的子节点（parentNode），拖到边缘时容器自动扩大 -->
<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'
import { DICT_TYPE } from '@/utils/constants'
import { getDictObj } from '@/utils/dict'

defineOptions({ name: 'AiWorkflowLoopNodeCard' })

const props = defineProps<{
  id: string
  label: string
  summary: string
  selected?: boolean
  runStatus?: number // 最近一次运行中该节点的状态，用于高亮
  invalid?: boolean // 校验未通过
  dimmed?: boolean // 运行回放中未执行
  readonly?: boolean // 运行回放：不显示添加提示
}>()

/** 运行状态字典的颜色对应的边框；类名需写全，供 UnoCSS 静态提取 */
const RUN_BORDER_CLASSES: Record<string, string> = {
  primary: 'border-[var(--el-color-primary)]',
  success: 'border-[var(--el-color-success)]',
  danger: 'border-[var(--el-color-danger)]',
  warning: 'border-[var(--el-color-warning)]',
  info: 'border-[var(--el-color-info)]'
}

const runStatusDict = computed(() =>
  props.runStatus === undefined
    ? undefined
    : getDictObj(DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS, props.runStatus)
) // 节点运行状态的字典项；没有运行状态时为空

const borderClass = computed(() => {
  if (props.invalid) {
    return 'border-[var(--el-color-danger)]'
  }
  if (props.selected) {
    return 'border-[var(--el-color-primary)]'
  }
  return (
    RUN_BORDER_CLASSES[runStatusDict.value?.colorType || ''] ||
    'border-[var(--el-color-primary-light-5)]'
  )
})
</script>

<template>
  <div
    class="h-full w-full flex flex-col border-2 border-solid rounded-8px bg-[var(--el-color-primary-light-9)]"
    :class="[borderClass, { 'opacity-50': dimmed }]"
  >
    <Handle type="target" :position="Position.Left" />
    <div class="px-12px pt-8px">
      <div class="flex items-center justify-between gap-8px">
        <span class="truncate text-13px font-600">
          <Icon icon="ep:refresh-right" class="mr-4px align-[-2px]" />{{ label }}
        </span>
        <span class="truncate text-12px text-[var(--el-text-color-secondary)]">{{ id }}</span>
      </div>
      <div class="mt-4px truncate text-12px text-[var(--el-text-color-secondary)]">
        {{ summary }}
      </div>
      <div v-if="runStatusDict" class="mt-4px">
        <el-tag size="small" :type="runStatusDict.colorType || undefined">{{
          runStatusDict.label
        }}</el-tag>
      </div>
    </div>
    <div
      class="m-8px flex-1 border border-dashed border-[var(--el-border-color)] rounded-6px p-8px text-12px text-[var(--el-text-color-placeholder)]"
    >
      <span v-if="!readonly"
        >循环体：选中本循环后点击左侧节点添加；每轮从入口执行到出口后回到循环</span
      >
    </div>
    <Handle type="source" :position="Position.Right" />
  </div>
</template>
