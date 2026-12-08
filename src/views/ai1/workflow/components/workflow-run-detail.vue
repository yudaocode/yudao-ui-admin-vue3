<!-- AI 工作流：运行详情。展示运行状态、输入输出与节点执行；运行中每秒轮询、等待确认时每 5 秒轮询，终态停止 -->
<template>
  <div v-loading="loading && !run">
    <template v-if="run">
      <el-descriptions :column="column" border size="small">
        <el-descriptions-item label="运行编号">{{ run.id }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <dict-tag :type="DICT_TYPE.AI_WORKFLOW_RUN_STATUS" :value="run.status" />
          <el-button
            v-if="(running || waiting) && stoppable"
            v-hasPermi="['ai1:workflow:test']"
            class="ml-8px"
            link
            type="danger"
            :loading="stopping"
            @click="handleStop"
          >
            停止
          </el-button>
        </el-descriptions-item>
        <el-descriptions-item label="工作流">
          {{ run.workflowName || '-' }}
          <span class="text-[var(--el-text-color-secondary)]">#{{ run.workflowId }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="耗时">
          {{ formatWorkflowDuration(run.duration) }}
        </el-descriptions-item>
        <el-descriptions-item label="开始时间">{{
          formatDate(run.startTime)
        }}</el-descriptions-item>
        <el-descriptions-item label="结束时间">
          {{ run.endTime ? formatDate(run.endTime) : '-' }}
        </el-descriptions-item>
        <el-descriptions-item v-if="run.errorMessage" label="错误信息" :span="column">
          <span class="whitespace-pre-wrap break-all text-[var(--el-color-danger)]">
            {{ run.errorMessage }}
          </span>
        </el-descriptions-item>
      </el-descriptions>

      <div class="mt-12px grid gap-12px" :class="column > 1 ? 'grid-cols-2' : 'grid-cols-1'">
        <div>
          <div class="mb-6px text-13px font-600">输入</div>
          <pre :class="JSON_CLASS">{{ formatWorkflowJson(run.inputs) }}</pre>
        </div>
        <div>
          <div class="mb-6px text-13px font-600">输出</div>
          <pre :class="JSON_CLASS">{{ formatWorkflowJson(run.outputs) }}</pre>
        </div>
      </div>

      <!-- 等待人工确认：填写表单后继续，或终止运行 -->
      <WorkflowRunConfirmCard
        v-if="waiting && waitingRow"
        :key="`${run.id}#${waitingRow.rowKey}`"
        :run-id="run.id"
        :node-key="waitingRow.nodeKey"
        :iteration-index="waitingRow.iterationIndex"
        :label="waitingRow.label"
        @submitted="refresh"
        @stop="handleStop"
      />

      <div
        v-if="showGraph && graph.nodes.length > 0"
        class="mt-12px h-320px border border-solid border-[var(--el-border-color)] rounded-4px"
      >
        <WorkflowRunGraphViewer
          :graph="graph"
          :status-map="statusMap"
          :finished="!running"
          :selected-key="selectedKey"
          @node-click="handleGraphNodeClick"
        />
      </div>

      <div class="mb-6px mt-12px flex items-center justify-between">
        <span class="text-13px font-600">节点执行</span>
        <el-text v-if="running" type="primary" size="small">
          <Icon icon="ep:loading" class="is-loading mr-3px" />运行中，自动刷新
        </el-text>
        <el-text v-else-if="waiting" type="warning" size="small">等待确认，自动刷新</el-text>
      </div>
      <el-table
        ref="tableRef"
        :data="nodeRows"
        row-key="rowKey"
        size="small"
        border
        empty-text="暂无节点"
        :row-class-name="({ row }) => (row.nodeKey === selectedKey ? 'current-row' : '')"
        @expand-change="handleExpand"
      >
        <el-table-column type="expand">
          <template #default="{ row }">
            <div v-if="row.status === undefined" class="px-12px py-4px text-12px">
              <el-text type="info">节点未执行，没有输入输出</el-text>
            </div>
            <div v-else v-loading="nodeLoadingKeys.has(row.rowKey)" class="px-12px py-4px">
              <div
                v-if="row.errorMessage"
                class="mb-8px whitespace-pre-wrap break-all text-12px text-[var(--el-color-danger)]"
              >
                {{ row.errorMessage }}
              </div>
              <div class="mb-4px text-12px text-[var(--el-text-color-secondary)]">节点输入</div>
              <pre :class="JSON_CLASS">{{
                formatWorkflowJson(nodeDetails[row.rowKey]?.inputs)
              }}</pre>
              <div class="mb-4px mt-8px text-12px text-[var(--el-text-color-secondary)]">
                节点输出
              </div>
              <!-- 生图：预览图片；语音合成、生成音乐：播放音频；生成视频：播放视频 -->
              <el-image
                v-if="
                  row.nodeType === AiWorkflowNodeTypeEnum.IMAGE &&
                  getImageUrl(nodeDetails[row.rowKey]?.outputs)
                "
                class="mb-8px h-160px max-w-full rounded-4px"
                fit="contain"
                :src="getImageUrl(nodeDetails[row.rowKey]?.outputs)"
                :preview-src-list="[getImageUrl(nodeDetails[row.rowKey]?.outputs)!]"
                preview-teleported
              />
              <template v-else-if="getMediaUrl(nodeDetails[row.rowKey]?.outputs)">
                <audio
                  v-if="AUDIO_NODE_TYPES.includes(row.nodeType)"
                  class="mb-8px block h-36px w-full max-w-320px"
                  controls
                  preload="none"
                  :src="getMediaUrl(nodeDetails[row.rowKey]?.outputs)"
                ></audio>
                <video
                  v-else-if="row.nodeType === AiWorkflowNodeTypeEnum.VIDEO"
                  class="mb-8px block h-160px max-w-full rounded-4px bg-black"
                  controls
                  preload="metadata"
                  :src="getMediaUrl(nodeDetails[row.rowKey]?.outputs)"
                ></video>
              </template>
              <pre :class="JSON_CLASS">{{
                formatWorkflowJson(nodeDetails[row.rowKey]?.outputs)
              }}</pre>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="节点" min-width="130">
          <template #default="{ row }">
            <div class="truncate">
              {{ row.label }}
              <el-tag
                v-if="row.iterationIndex !== undefined && row.iterationIndex >= 0"
                class="ml-4px"
                size="small"
                type="info"
              >
                第 {{ row.iterationIndex + 1 }} 轮
              </el-tag>
            </div>
            <div class="truncate text-12px text-[var(--el-text-color-secondary)]">
              {{ row.nodeKey }}
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag
              v-if="row.status !== undefined"
              size="small"
              :type="getNodeStatusDict(row.status)?.colorType || undefined"
            >
              {{ getNodeStatusDict(row.status)?.label ?? row.status }}
            </el-tag>
            <!-- 没有运行记录：运行中为未开始，结束后为未执行 -->
            <el-tag v-else size="small" type="info">{{ active ? '未开始' : '未执行' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="耗时" width="90" align="right">
          <template #default="{ row }">
            {{ formatWorkflowDuration(row.duration) }}
            <div v-if="row.retryCount" class="text-12px text-[var(--el-color-warning)]">
              重试 {{ row.retryCount }} 次
            </div>
          </template>
        </el-table-column>
      </el-table>
    </template>
    <el-empty v-else-if="!loading" description="暂无运行记录" />
  </div>
</template>

<script setup lang="ts">
import type { TableInstance } from 'element-plus'
import { formatDate } from '@/utils/formatTime'
import type { AiWorkflowNodeRunRespVO, AiWorkflowRunRespVO } from '@/api/ai1/workflow/run'
import {
  getWorkflowRun,
  getWorkflowRunGraph,
  getWorkflowRunNode,
  stopWorkflowRun
} from '@/api/ai1/workflow/run'
import { DICT_TYPE, getDictObj } from '@/utils/dict'
import {
  AiWorkflowNodeRunStatusEnum,
  AiWorkflowNodeTypeEnum,
  isAiWorkflowRunning,
  isAiWorkflowWaiting
} from '@/views/ai1/utils/constants'
import { formatWorkflowDuration, formatWorkflowJson } from '@/views/ai1/utils/format'
import WorkflowRunGraphViewer from './workflow-run-graph-viewer.vue'
import WorkflowRunConfirmCard from './workflow-run-confirm-card.vue'
import { getWorkflowNodeLabel } from '../utils/node'
import { parseWorkflowRunGraph } from '../utils/graph'

type NodeSummary = NonNullable<AiWorkflowRunRespVO['nodes']>[number] // 节点运行摘要

/** AI 工作流：运行详情 */
defineOptions({ name: 'AiWorkflowRunDetail' })

const POLL_INTERVAL = 1000 // 运行中的轮询间隔（毫秒）
const WAITING_POLL_INTERVAL = 5000 // 等待确认的轮询间隔（毫秒）：发现其它人已确认、已停止或已超时
const RETRY_POLL_INTERVAL = 5000 // 加载失败（例如说网络中断）后的重试间隔（毫秒）
const MAX_RETRY_COUNT = 3 // 连续失败的最大重试次数：超过后停止自动刷新，重新打开即可再加载
/** 输入输出 JSON 的展示样式；类名需写全，供 UnoCSS 静态提取 */
const JSON_CLASS =
  'm-0 max-h-240px overflow-auto whitespace-pre-wrap break-all rounded-4px bg-[var(--el-fill-color-light)] px-10px py-8px font-mono text-12px leading-normal'

/** 节点执行表格的行：运行摘要字段为空表示节点没有运行记录；循环体内的节点每轮一行 */
interface NodeRow extends Partial<NodeSummary> {
  rowKey: string // 行编号：节点编号#轮次
  nodeKey: string // 图中的节点编号
  nodeType: string // 节点类型；图中找不到该节点时为空串
  label: string // 节点名称；图中找不到该节点时显示节点编号
}

const props = withDefaults(
  defineProps<{
    runId?: number // 运行编号
    column?: number // 描述列数：抽屉中用 1，弹窗中用 2
    stoppable?: boolean // 是否展示停止按钮
    showGraph?: boolean // 是否展示运行图回放
  }>(),
  { column: 2, stoppable: true, showGraph: false }
)

const emit = defineEmits<{
  change: [run: AiWorkflowRunRespVO | undefined, statusMap: Record<string, number>] // 每次轮询结果，用于画布节点着色；切换运行时为空
  finished: [run: AiWorkflowRunRespVO] // 运行进入终态（成功、失败或已取消）
}>()

const message = useMessage() // 消息弹窗
const loading = ref(false) // 运行加载中；轮询期间保留已有内容
const stopping = ref(false) // 停止请求中
const run = ref<AiWorkflowRunRespVO>() // 当前运行，含节点摘要
const graph = ref<{ nodes: any[]; edges: any[] }>({ nodes: [], edges: [] }) // 本次运行使用的图
const nodeDetails = ref<Record<string, AiWorkflowNodeRunRespVO>>({}) // rowKey → 节点输入输出快照，展开时按需加载
const nodeLoadingKeys = ref(new Set<string>()) // 正在加载快照的行
const expandedKeys = new Set<string>() // 已展开的行（rowKey）；轮询时据此刷新快照，不参与渲染
const selectedKey = ref<string>() // 表格与回放图中高亮的节点
const tableRef = ref<TableInstance>() // 节点执行表格，用于从回放图展开行
let pollTimer: ReturnType<typeof setTimeout> | undefined // 轮询定时器；运行结束、切换运行或卸载时清除
let unmounted = false // 已卸载：不再发起请求
let currentRefresh = {} // 最近一次加载：只接收它的结果，较早发出、较晚返回的结果丢弃
let failCount = 0 // 连续加载失败的次数；成功、切换运行时清零

const running = computed(() => isAiWorkflowRunning(run.value?.status)) // 运行中：继续轮询
const waiting = computed(() => isAiWorkflowWaiting(run.value?.status)) // 等待确认：展示确认卡片，慢速轮询
const active = computed(() => running.value || waiting.value) // 未结束：未执行节点显示未开始

/** 行编号：节点编号#轮次，循环外的轮次为 -1 */
const toRowKey = (nodeKey: string, iterationIndex?: number) => `${nodeKey}#${iterationIndex ?? -1}`

/** 输出音频的节点类型：语音合成、生成音乐 */
const AUDIO_NODE_TYPES: string[] = [AiWorkflowNodeTypeEnum.SPEECH, AiWorkflowNodeTypeEnum.MUSIC]

/** 生图节点输出中的图片地址 */
const getImageUrl = (outputs?: Record<string, unknown> | null) =>
  typeof outputs?.url === 'string' && outputs.url ? outputs.url : undefined

/** 语音合成、生成音乐、生成视频节点输出中的文件地址：只播放 http(s) 地址 */
const getMediaUrl = (outputs?: Record<string, unknown> | null) =>
  typeof outputs?.url === 'string' && /^https?:\/\//i.test(outputs.url) ? outputs.url : undefined

/** 节点运行状态的字典项 */
const getNodeStatusDict = (status: number) =>
  getDictObj(DICT_TYPE.AI_WORKFLOW_NODE_RUN_STATUS, status)

/** nodeKey → 节点运行状态；循环体内的节点取最近一轮 */
const statusMap = computed(() => {
  const result: Record<string, number> = {}
  run.value?.nodes?.forEach((node) => (result[node.nodeKey] = node.status))
  return result
})

/** 表格行：已执行的节点按开始时间在前，未执行的节点按图中顺序在后 */
const nodeRows = computed<NodeRow[]>(() => {
  const graphNodes = new Map(graph.value.nodes.map((node) => [node.id, node]))
  const toRow = (nodeKey: string, summary?: NodeSummary): NodeRow => {
    const node = graphNodes.get(nodeKey)
    return {
      ...summary,
      rowKey: toRowKey(nodeKey, summary?.iterationIndex),
      nodeKey,
      nodeType: node?.type ?? '',
      label: node ? getWorkflowNodeLabel(node) : nodeKey
    }
  }
  const executed = (run.value?.nodes || []).map((summary) => toRow(summary.nodeKey, summary))
  const executedKeys = new Set(executed.map((row) => row.nodeKey))
  const pending = graph.value.nodes
    .filter((node) => !executedKeys.has(node.id))
    .map((node) => toRow(node.id))
  return [...executed, ...pending]
})

/** 等待确认的行：同一时间只有一个 */
const waitingRow = computed(() =>
  nodeRows.value.find((row) => row.status === AiWorkflowNodeRunStatusEnum.WAITING)
)

/** 停止轮询 */
const clearPoll = () => {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = undefined
  }
}

/** 加载本次运行使用的图：节点名称、类型从图中对照 */
const loadGraph = async (runId: number) => {
  const data = await getWorkflowRunGraph(runId)
  if (!unmounted && runId === props.runId) {
    graph.value = parseWorkflowRunGraph(data)
  }
}

/** 加载运行；运行中继续轮询，加载失败时（例如说网络中断）未结束的运行稍后重试 */
const refresh = async () => {
  clearPoll()
  const current = (currentRefresh = {})
  const runId = props.runId
  if (!runId) {
    run.value = undefined
    return
  }
  if (unmounted) {
    return
  }
  loading.value = true
  try {
    const previousStatus = new Map(
      (run.value?.nodes || []).map((n) => [toRowKey(n.nodeKey, n.iterationIndex), n.status])
    )
    // 只有已加载过、并且未结束的运行进入终态时才算结束；首次打开已结束的运行不触发
    const wasActive = active.value
    const data = await getWorkflowRun(runId)
    // 期间已卸载、或已发起更新的加载（轮询、停止、确认、切换运行），丢弃旧结果
    if (unmounted || current !== currentRefresh) {
      return
    }
    failCount = 0
    run.value = data
    emit('change', data, statusMap.value)
    // 已展开的节点状态变化后，刷新输入输出
    data.nodes?.forEach((node) => {
      const rowKey = toRowKey(node.nodeKey, node.iterationIndex)
      if (expandedKeys.has(rowKey) && previousStatus.get(rowKey) !== node.status) {
        loadNodeDetail(node.nodeKey, node.iterationIndex)
      }
    })
    if (isAiWorkflowRunning(data.status)) {
      pollTimer = setTimeout(refresh, POLL_INTERVAL)
    } else if (isAiWorkflowWaiting(data.status)) {
      pollTimer = setTimeout(refresh, WAITING_POLL_INTERVAL)
    } else if (wasActive) {
      emit('finished', data)
    }
  } catch {
    // 错误已由请求统一提示；还没加载到、或仍未结束时重试，连续失败超过上限后停止，避免一直提示
    if (unmounted || current !== currentRefresh || (run.value && !active.value)) {
      return
    }
    failCount++
    if (failCount <= MAX_RETRY_COUNT) {
      pollTimer = setTimeout(refresh, RETRY_POLL_INTERVAL)
    } else {
      message.warning('运行状态多次加载失败，已停止自动刷新，请稍后重新打开查看')
    }
  } finally {
    if (current === currentRefresh) {
      loading.value = false
    }
  }
}

/** 加载节点输入输出快照；循环体内的节点按轮次 */
const loadNodeDetail = async (nodeKey: string, iterationIndex?: number) => {
  const runId = props.runId
  if (!runId) {
    return
  }
  const rowKey = toRowKey(nodeKey, iterationIndex)
  nodeLoadingKeys.value.add(rowKey)
  try {
    const data = await getWorkflowRunNode(runId, nodeKey, iterationIndex)
    if (!unmounted && runId === props.runId) {
      nodeDetails.value[rowKey] = data
    }
  } finally {
    nodeLoadingKeys.value.delete(rowKey)
  }
}

/** 展开、收起节点行：展开时选中该节点，快照缺失或状态已变化时重新加载 */
const handleExpand = (row: NodeRow, expanded: NodeRow[] | boolean) => {
  const isExpanded = Array.isArray(expanded)
    ? expanded.some((item) => item.rowKey === row.rowKey)
    : expanded
  if (!isExpanded) {
    expandedKeys.delete(row.rowKey)
    return
  }
  expandedKeys.add(row.rowKey)
  selectedKey.value = row.nodeKey
  if (row.status !== undefined && nodeDetails.value[row.rowKey]?.status !== row.status) {
    loadNodeDetail(row.nodeKey, row.iterationIndex)
  }
}

/** 点击回放图中的节点：展开表格中对应的行；循环体内的节点展开最近一轮 */
const handleGraphNodeClick = (nodeKey: string) => {
  selectedKey.value = nodeKey
  const rows = nodeRows.value.filter((item) => item.nodeKey === nodeKey)
  const row = rows[rows.length - 1]
  if (row && !expandedKeys.has(row.rowKey)) {
    tableRef.value?.toggleRowExpansion(row, true)
  }
}

/** 停止运行：停止后刷新一次状态 */
const handleStop = async () => {
  if (!run.value) {
    return
  }
  try {
    await message.confirm('确认停止本次运行？已发出的模型请求不会撤回。')
  } catch {
    return
  }
  stopping.value = true
  try {
    await stopWorkflowRun(run.value.id)
    message.success('已停止')
    await refresh()
  } finally {
    stopping.value = false
  }
}

watch(
  () => props.runId,
  (runId) => {
    clearPoll()
    run.value = undefined
    graph.value = { nodes: [], edges: [] }
    nodeDetails.value = {}
    nodeLoadingKeys.value = new Set()
    expandedKeys.clear()
    selectedKey.value = undefined
    failCount = 0
    // 画布上不再保留上一次运行的节点状态
    emit('change', undefined, {})
    if (runId) {
      loadGraph(runId)
    }
    refresh()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  unmounted = true
  clearPoll()
})

defineExpose({ refresh, stop: handleStop, run, statusMap })
</script>
