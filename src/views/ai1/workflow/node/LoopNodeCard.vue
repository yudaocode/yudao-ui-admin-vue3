<!-- AI 工作流：画布上的循环容器。体内节点是它的子节点（parentNode），拖到边缘时容器自动扩大 -->
<template>
  <div
    class="group relative h-full w-full flex flex-col border-2 border-solid rounded-8px bg-[var(--el-color-primary-light-9)]"
    :class="[borderClass, { 'opacity-50': dimmed }]"
    :data-node-id="id"
    data-testid="workflow-node-card"
  >
    <Handle type="target" :position="Position.Left" />
    <div class="px-12px pt-8px">
      <div class="flex items-center justify-between gap-8px">
        <span class="flex min-w-0 items-center gap-8px text-13px font-600">
          <span
            class="h-22px w-22px flex shrink-0 items-center justify-center rounded-5px text-white"
            :style="{ backgroundColor: meta.color }"
          >
            <Icon :icon="meta.icon" :size="13" />
          </span>
          <span class="truncate">{{ label }}</span>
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
        >循环体：选中本循环后从节点库添加节点；每轮从入口执行到出口后回到循环</span
      >
    </div>
    <Handle type="source" :position="Position.Right" />
    <!-- 连接点旁的「+」：在循环后面插入节点 -->
    <button
      v-if="actions"
      type="button"
      class="nodrag nopan absolute top-1/2 h-18px w-18px flex cursor-pointer items-center justify-center border-none rounded-full bg-[var(--el-color-primary)] p-0 text-white opacity-0 -right-28px -translate-y-1/2 focus-visible:opacity-100 group-hover:opacity-100"
      aria-label="在后面插入节点"
      data-testid="workflow-node-insert"
      @click.stop="actions.openInsert(id, undefined, $event.currentTarget as HTMLElement)"
    >
      <Icon icon="ep:plus" :size="12" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { Handle, Position } from '@vue-flow/core'
import { DICT_TYPE, getDictObj } from '@/utils/dict'
import { AiWorkflowNodeTypeEnum } from '@/views/ai1/utils/constants'
import { WORKFLOW_NODE_CARD_ACTIONS_KEY, getWorkflowNodeMeta } from './meta'

/** AI 工作流：画布上的循环容器 */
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

const meta = getWorkflowNodeMeta(AiWorkflowNodeTypeEnum.LOOP)
const actions = inject(WORKFLOW_NODE_CARD_ACTIONS_KEY, undefined) // 编辑器提供的操作；只读画布为空

/** 节点运行状态的字典项；没有运行状态时为空 */
const runStatusDict = computed(() =>
  props.runStatus === undefined
    ? undefined
    : getDictObj(DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS, props.runStatus)
)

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
