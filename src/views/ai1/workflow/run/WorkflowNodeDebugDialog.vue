<!-- AI 工作流：单节点试跑弹窗。按当前画布只执行一个节点：手填它引用的上游输出，同步展示输入、输出；不落运行记录 -->
<template>
  <Dialog v-model="visible" :title="`单节点试跑 · ${nodeLabel}`" width="760px">
    <div data-testid="workflow-node-debug">
      <div class="mb-8px flex items-center justify-between">
        <span class="text-13px font-600">上游输出</span>
        <el-button link type="primary" @click="resetState">按引用重新生成</el-button>
      </div>
      <el-input
        v-model="stateText"
        type="textarea"
        :rows="8"
        class="font-mono"
        :placeholder="STATE_PLACEHOLDER"
        data-testid="workflow-node-debug-state"
      />
      <div class="mt-6px text-12px leading-20px text-[var(--el-text-color-secondary)]">
        已按节点配置里的
        <span v-pre>{{ 节点编号.字段 }}</span>
        引用生成骨架；只执行这一个节点，不会运行上下游，也不会产生运行记录。
      </div>

      <template v-if="result">
        <el-descriptions class="mt-12px" :column="2" border size="small">
          <el-descriptions-item label="状态">
            <dict-tag :type="DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS" :value="result.status" />
          </el-descriptions-item>
          <el-descriptions-item label="耗时">
            {{ formatWorkflowDuration(result.duration) }}
          </el-descriptions-item>
          <el-descriptions-item v-if="result.errorMessage" label="错误信息" :span="2">
            <span class="whitespace-pre-wrap break-all text-[var(--el-color-danger)]">
              {{ result.errorMessage }}
            </span>
          </el-descriptions-item>
        </el-descriptions>
        <div class="mt-12px grid grid-cols-2 gap-12px">
          <div>
            <div class="mb-6px text-13px font-600">输入</div>
            <pre :class="JSON_CLASS" data-testid="workflow-node-debug-inputs">{{
              formatWorkflowJson(result.inputs)
            }}</pre>
          </div>
          <div>
            <div class="mb-6px text-13px font-600">输出</div>
            <pre :class="JSON_CLASS" data-testid="workflow-node-debug-outputs">{{
              formatWorkflowJson(result.outputs)
            }}</pre>
          </div>
        </div>
      </template>
    </div>
    <template #footer>
      <el-button @click="visible = false">关 闭</el-button>
      <el-button type="primary" :loading="running" @click="handleRun">试 跑</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { WorkflowRunApi, type WorkflowNodeDebugRespVO } from '@/api/ai1/workflow/run'
import { DICT_TYPE } from '@/utils/dict'
import { formatWorkflowDuration, formatWorkflowJson } from '@/views/ai1/utils/format'
import { getWorkflowNodeLabel } from '../node/constants'
import type { WorkflowGraph, WorkflowGraphNode } from '../graph/graph'

/** AI 工作流：单节点试跑弹窗 */
defineOptions({ name: 'AiWorkflowNodeDebugDialog' })

const JSON_CLASS =
  'm-0 max-h-240px overflow-auto whitespace-pre-wrap break-all rounded-4px bg-[var(--el-fill-color-light)] px-10px py-8px font-mono text-12px leading-normal'
const STATE_PLACEHOLDER = 'key 为节点编号，value 为该节点的输出，例如 {"start": {"city": "杭州"}}'
/** 引用表达式：{{节点编号.字段路径}}，与后端 AiWorkflowGraphParser 的引用格式一致 */
const REFERENCE_PATTERN = /\{\{\s*([\w-]+)\.([\w-]+(?:\.[\w-]+)*)\s*\}\}/g

const message = useMessage() // 消息弹窗
const visible = ref(false) // 弹窗是否展示
const running = ref(false) // 试跑中
const workflowId = ref<number>() // 工作流编号
const graph = ref<WorkflowGraph>() // 打开时的画布图
const node = ref<WorkflowGraphNode>() // 试跑的节点
const stateText = ref('') // 手填的上游输出（JSON）
const result = ref<WorkflowNodeDebugRespVO>() // 最近一次试跑结果
let pendingRun: Promise<WorkflowNodeDebugRespVO> | undefined // 进行中的试跑：重新打开弹窗时丢弃，未返回的结果不再回写

/** 节点名称：自定义名称，空则为类型名称 */
const nodeLabel = computed(() => (node.value ? getWorkflowNodeLabel(node.value) : ''))

/** 收集配置里的全部引用，生成上游输出的骨架：节点编号 → 字段路径（多级字段生成嵌套对象） */
const buildStateSkeleton = (config: Record<string, any> | undefined) => {
  const state: Record<string, any> = {}
  const text = JSON.stringify(config || {})
  for (const match of text.matchAll(REFERENCE_PATTERN)) {
    const path = match[2].split('.')
    let target = (state[match[1]] ??= {})
    path.forEach((key, index) => {
      if (index === path.length - 1) {
        target[key] ??= ''
        return
      }
      if (typeof target[key] !== 'object' || target[key] === null) {
        target[key] = {}
      }
      target = target[key]
    })
  }
  return state
}

/** 按当前节点配置重新生成上游输出 */
const resetState = () => {
  stateText.value = JSON.stringify(buildStateSkeleton(node.value?.data?.config), null, 2)
}

/** 打开弹窗：graph 为当前画布（可未保存修改），nodeId 为试跑的节点 */
const open = (options: { workflowId: number; graph: WorkflowGraph; nodeId: string }) => {
  const target = options.graph.nodes.find((item) => item.id === options.nodeId)
  if (!target) {
    message.warning('节点不存在，请刷新画布后重试')
    return
  }
  workflowId.value = options.workflowId
  graph.value = options.graph
  node.value = target
  result.value = undefined
  pendingRun = undefined
  running.value = false
  resetState()
  visible.value = true
}

/** 试跑：上游输出需为 JSON 对象 */
const handleRun = async () => {
  let state: Record<string, any>
  try {
    state = stateText.value.trim() ? JSON.parse(stateText.value) : {}
  } catch {
    message.error('上游输出不是合法的 JSON')
    return
  }
  if (typeof state !== 'object' || state === null || Array.isArray(state)) {
    message.error('上游输出需为 JSON 对象，key 为节点编号')
    return
  }
  running.value = true
  const run = (pendingRun = WorkflowRunApi.debugWorkflowNode({
    workflowId: workflowId.value!,
    graph: JSON.stringify(graph.value),
    nodeKey: node.value!.id,
    state
  }))
  try {
    const data = await run
    if (run === pendingRun) {
      result.value = data
    }
  } finally {
    if (run === pendingRun) {
      pendingRun = undefined
      running.value = false
    }
  }
}

defineExpose({ open })
</script>
