<!-- AI 工作流：画布节点卡片。条件节点按分支渲染多个出边端口，端口编号即 edge.sourceHandle -->
<template>
  <div
    class="w-220px border border-solid rounded-6px bg-[var(--el-bg-color)] py-8px"
    :class="[borderClass, { 'opacity-50': dimmed }]"
  >
    <Handle v-if="type !== 'start'" type="target" :position="Position.Left" />
    <div class="px-12px">
      <div class="flex items-center justify-between gap-8px">
        <span class="truncate text-13px font-600">{{ label }}</span>
        <span class="truncate text-12px text-[var(--el-text-color-secondary)]">{{ id }}</span>
      </div>
      <div class="mt-4px truncate text-12px text-[var(--el-text-color-secondary)]">
        {{ summary }}
      </div>
      <div v-if="runStatusOption" class="mt-4px">
        <el-tag size="small" :type="runStatusOption.type">{{ runStatusOption.label }}</el-tag>
      </div>
    </div>
    <!-- 条件节点：每个分支一个出边端口 -->
    <template v-if="type === WORKFLOW_NODE_CONDITION">
      <div
        v-for="handle in conditionHandles"
        :key="handle.id"
        class="relative mt-4px border-t border-t-dashed border-[var(--el-border-color-lighter)] px-12px pt-4px text-right text-12px"
      >
        {{ handle.label }}
        <Handle :id="handle.id" type="source" :position="Position.Right" />
      </div>
    </template>
    <Handle v-else-if="type !== 'end'" type="source" :position="Position.Right" />
  </div>
</template>

<script setup lang="ts">
import { Handle, Position, useVueFlow } from '@vue-flow/core'
import { getWorkflowRunNodeStatusOption } from '../run/constants'
import { WORKFLOW_NODE_CONDITION, getConditionHandles } from './constants'

/** AI 工作流：画布节点卡片 */
defineOptions({ name: 'AiWorkflowNodeCard' })

const props = defineProps<{
  id: string
  type: string
  label: string
  summary: string
  config: Record<string, any>
  selected?: boolean
  runStatus?: number // 最近一次运行中该节点的状态，用于高亮
  invalid?: boolean // 校验未通过
  dimmed?: boolean // 运行回放中未执行的节点
}>()

/** 运行状态对应的边框；类名需写全，供 UnoCSS 静态提取 */
const RUN_BORDER_CLASSES: Record<string, string> = {
  primary: 'border-[var(--el-color-primary)]',
  success: 'border-[var(--el-color-success)]',
  danger: 'border-[var(--el-color-danger)]',
  warning: 'border-[var(--el-color-warning)]'
}

const { updateNodeInternals } = useVueFlow()

const conditionHandles = computed(() => getConditionHandles(props.config))
const runStatusOption = computed(() => getWorkflowRunNodeStatusOption(props.runStatus))

const borderClass = computed(() => {
  if (props.invalid) {
    return 'border-[var(--el-color-danger)]'
  }
  if (props.selected) {
    return 'border-[var(--el-color-primary)]'
  }
  return RUN_BORDER_CLASSES[runStatusOption.value?.type || ''] || 'border-[var(--el-border-color)]'
})

/** 分支增删后，通知 Vue Flow 重新计算端口位置 */
watch(
  () => conditionHandles.value.map((handle) => handle.id).join(','),
  () => nextTick(() => updateNodeInternals([props.id]))
)
</script>
