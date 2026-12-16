<!-- AI 工作流：画布节点卡片。按节点分组着色；条件分支、意图识别按分支（意图）渲染多个出边端口，端口编号即 edge.sourceHandle -->
<template>
  <div
    class="group relative w-220px border border-solid rounded-8px bg-[var(--el-bg-color)] pb-8px shadow-[var(--el-box-shadow-lighter)]"
    :class="[borderClass, { 'opacity-50': dimmed }]"
    :data-node-id="id"
    data-testid="workflow-node-card"
  >
    <!-- 顶部色条：节点所在分组的颜色 -->
    <div class="h-3px rounded-t-7px" :style="{ backgroundColor: meta.color }"></div>
    <Handle v-if="type !== AiWorkflowNodeTypeEnum.START" type="target" :position="Position.Left" />
    <!-- 悬停时卡片右上角的「试跑」：单节点试跑；位于上边缘，避开右侧连接点旁的「+」 -->
    <button
      v-if="debuggable"
      type="button"
      class="nodrag nopan absolute right-8px h-20px flex cursor-pointer items-center gap-2px border border-[var(--el-color-primary)] rounded-10px border-solid bg-[var(--el-bg-color)] px-6px text-11px text-[var(--el-color-primary)] leading-18px opacity-0 -top-10px focus-visible:opacity-100 group-hover:opacity-100 hover:bg-[var(--el-color-primary-light-9)]"
      aria-label="单节点试跑"
      title="单节点试跑"
      data-testid="workflow-node-debug"
      @click.stop="actions?.openDebug(id)"
    >
      <Icon icon="ep:video-play" :size="12" />
      试跑
    </button>
    <div class="px-10px pt-8px">
      <div class="flex items-center gap-8px">
        <span
          class="h-26px w-26px flex shrink-0 items-center justify-center rounded-6px text-white"
          :style="{ backgroundColor: meta.color }"
        >
          <Icon :icon="meta.icon" :size="15" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="truncate text-13px font-600 leading-18px">{{ label }}</div>
          <div class="truncate text-11px leading-16px text-[var(--el-text-color-placeholder)]">
            {{ id }}
          </div>
        </div>
        <el-tag v-if="runStatusDict" size="small" :type="runStatusDict.colorType || undefined">
          {{ runStatusDict.label }}
        </el-tag>
      </div>
      <!-- 关键配置：「名称：内容」拆成两行，内容最多两行 -->
      <div
        v-if="summaryLines.head"
        class="mt-6px truncate rounded-4px bg-[var(--el-fill-color-light)] px-6px py-2px text-12px leading-18px text-[var(--el-text-color-regular)]"
      >
        {{ summaryLines.head }}
      </div>
      <div
        v-if="summaryLines.body"
        class="line-clamp-2 mt-4px break-all text-12px leading-18px text-[var(--el-text-color-secondary)]"
      >
        {{ summaryLines.body }}
      </div>
    </div>
    <!-- 条件分支、意图识别：每个分支（意图）一个出边端口 -->
    <template v-if="isWorkflowRouteNode(type)">
      <div
        v-for="handle in routeHandles"
        :key="handle.id"
        class="relative mt-4px border-t border-t-dashed border-[var(--el-border-color-lighter)] px-10px pt-4px text-right text-12px"
      >
        <div class="truncate">{{ handle.label }}</div>
        <Handle :id="handle.id" type="source" :position="Position.Right" />
        <button
          v-if="actions"
          type="button"
          class="nodrag nopan absolute top-1/2 h-18px w-18px flex cursor-pointer items-center justify-center border-none rounded-full bg-[var(--el-color-primary)] p-0 text-white opacity-0 -right-28px -translate-y-1/2 focus-visible:opacity-100 group-hover:opacity-100"
          :aria-label="`从「${handle.label}」插入节点`"
          data-testid="workflow-node-insert"
          :data-handle-id="handle.id"
          @click.stop="handleInsert($event, handle.id)"
        >
          <Icon icon="ep:plus" :size="12" />
        </button>
      </div>
    </template>
    <template v-else-if="type !== AiWorkflowNodeTypeEnum.END">
      <Handle type="source" :position="Position.Right" />
      <!-- 连接点旁的「+」：在这个节点后面插入节点 -->
      <button
        v-if="actions"
        type="button"
        class="nodrag nopan absolute top-1/2 h-18px w-18px flex cursor-pointer items-center justify-center border-none rounded-full bg-[var(--el-color-primary)] p-0 text-white opacity-0 -right-28px -translate-y-1/2 focus-visible:opacity-100 group-hover:opacity-100"
        aria-label="在后面插入节点"
        data-testid="workflow-node-insert"
        @click.stop="handleInsert($event)"
      >
        <Icon icon="ep:plus" :size="12" />
      </button>
    </template>
  </div>
</template>

<script setup lang="ts">
import { Handle, Position, useVueFlow } from '@vue-flow/core'
import { DICT_TYPE, getDictObj } from '@/utils/dict'
import { AiWorkflowNodeTypeEnum } from '@/views/ai1/utils/constants'
import { getWorkflowRouteHandles, isWorkflowRouteNode } from './constants'
import {
  WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES,
  WORKFLOW_NODE_CARD_ACTIONS_KEY,
  getWorkflowNodeMeta
} from './meta'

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

/** 运行状态字典的颜色对应的边框；类名需写全，供 UnoCSS 静态提取 */
const RUN_BORDER_CLASSES: Record<string, string> = {
  primary: 'border-[var(--el-color-primary)]',
  success: 'border-[var(--el-color-success)]',
  danger: 'border-[var(--el-color-danger)]',
  warning: 'border-[var(--el-color-warning)]',
  info: 'border-[var(--el-color-info)]'
}
const SUMMARY_HEAD_MAX_LENGTH = 24 // 摘要里「名称：内容」的名称超过这个长度时不拆行

const { updateNodeInternals } = useVueFlow()
const actions = inject(WORKFLOW_NODE_CARD_ACTIONS_KEY, undefined) // 编辑器提供的操作；只读画布为空

const meta = computed(() => getWorkflowNodeMeta(props.type))
/** 是否显示「试跑」：编辑器画布上，开始、循环、人工确认以外的节点 */
const debuggable = computed(
  () => !!actions && !WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES.includes(props.type)
)
const routeHandles = computed(() => getWorkflowRouteHandles(props.type, props.config))
/** 节点运行状态的字典项；没有运行状态时为空 */
const runStatusDict = computed(() =>
  props.runStatus === undefined
    ? undefined
    : getDictObj(DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS, props.runStatus)
)

/** 关键配置分行：摘要为「名称：内容」时拆成两行，否则整段作为内容 */
const summaryLines = computed(() => {
  const index = props.summary.indexOf('：')
  return index > 0 && index <= SUMMARY_HEAD_MAX_LENGTH
    ? { head: props.summary.slice(0, index), body: props.summary.slice(index + 1) }
    : { head: '', body: props.summary }
})

const borderClass = computed(() => {
  if (props.invalid) {
    return 'border-[var(--el-color-danger)]'
  }
  if (props.selected) {
    return 'border-[var(--el-color-primary)]'
  }
  return (
    RUN_BORDER_CLASSES[runStatusDict.value?.colorType || ''] || 'border-[var(--el-border-color)]'
  )
})

/** 点击连接点旁的「+」：让编辑器在这个出口后面插入节点 */
const handleInsert = (event: MouseEvent, handleId?: string) => {
  actions?.openInsert(props.id, handleId, event.currentTarget as HTMLElement)
}

/** 分支、意图增删后，通知 Vue Flow 重新计算端口位置 */
watch(
  () => routeHandles.value.map((handle) => handle.id).join(','),
  () => nextTick(() => updateNodeInternals([props.id]))
)
</script>
