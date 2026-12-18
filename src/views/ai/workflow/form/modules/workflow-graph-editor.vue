<!-- AI 工作流：Vue Flow 图编辑器。节点配置保存在 data.config，条件分支、意图识别的出边用 sourceHandle 区分出口 -->
<script setup lang="ts">
import type { Connection, EdgeMouseEvent, GraphNode, NodeMouseEvent } from '@vue-flow/core'
import type { AiAgentRespVO } from '@/api/ai/agent'
import type { AiChannelRespVO } from '@/api/ai/channel'
import type { AiKnowledgeRespVO } from '@/api/ai/knowledge'
import type { AiMcpRespVO } from '@/api/ai/mcp'
import type { AiModelRespVO } from '@/api/ai/model'
import type { AiToolRespVO } from '@/api/ai/tool'
import type {
  WorkflowGraph,
  WorkflowGraphError,
  WorkflowGraphNode,
  WorkflowStartParameter
} from '@/views/ai/workflow/utils'
import type { WorkflowContextMenuItem } from './workflow-context-menu.vue'
import type { WorkflowToolbarAction } from './workflow-toolbar.vue'

import { MarkerType, VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import { onClickOutside, useClipboard, useEventListener, watchDebounced } from '@vueuse/core'

import { getSimpleAgentList } from '@/api/ai/agent'
import { getSimpleChannelList } from '@/api/ai/channel'
import { getSimpleKnowledgeList } from '@/api/ai/knowledge'
import { getSimpleMcpList } from '@/api/ai/mcp'
import { getSimpleModelList } from '@/api/ai/model'
import { getSimpleToolList } from '@/api/ai/tool'
import { AiModelTypeEnum, AiWorkflowNodeTypeEnum } from '@/utils/constants'
import {
  AiWorkflowNodeTypeLabels,
  WORKFLOW_ADDABLE_NODE_TYPES,
  WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES,
  WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS,
  WORKFLOW_LOOP_BODY_OFFSET,
  WORKFLOW_LOOP_ITEM_FIELDS,
  WORKFLOW_NODE_CARD_ACTIONS_KEY,
  WORKFLOW_NODE_DRAG_DATA_TYPE,
  WORKFLOW_TEMPLATE_OUTPUT_KEY,
  createDefaultWorkflowGraph,
  createWorkflowNodeConfig,
  getWorkflowCodeOutputFields,
  getWorkflowConfirmOutputFields,
  getWorkflowLoopOutputFields,
  getWorkflowLoopStyle,
  getWorkflowNodeLabel,
  getWorkflowNodeMeta,
  getWorkflowRouteHandles,
  getWorkflowStructuredOutputFields,
  isVueFlowGraph,
  isWorkflowRouteNode,
  layoutWorkflowGraph,
  nextEdgeId,
  nextWorkflowNodeId,
  normalizeEdgeIds,
  sortParentNodesFirst,
  summarizeWorkflowExtraNode,
  summarizeWorkflowNode,
  useWorkflowHistory
} from '@/views/ai/workflow/utils'

import { WorkflowNodeCard, LoopNodeCard } from '../../components'
import LlmNodeForm from './node/llm-node-form.vue'
import KnowledgeNodeForm from './node/knowledge-node-form.vue'
import ConditionNodeForm from './node/condition-node-form.vue'
import HttpNodeForm from './node/http-node-form.vue'
import CodeNodeForm from './node/code-node-form.vue'
import AgentNodeForm from './node/agent-node-form.vue'
import SearchNodeForm from './node/search-node-form.vue'
import LoopNodeForm from './node/loop-node-form.vue'
import ConfirmNodeForm from './node/confirm-node-form.vue'
import ImageNodeForm from './node/image-node-form.vue'
import FileRecognizeNodeForm from './node/file-recognize-node-form.vue'
import SpeechNodeForm from './node/speech-node-form.vue'
import VideoNodeForm from './node/video-node-form.vue'
import MusicNodeForm from './node/music-node-form.vue'
import MindMapNodeForm from './node/mind-map-node-form.vue'
import McpNodeForm from './node/mcp-node-form.vue'
import ToolNodeForm from './node/tool-node-form.vue'
import IntentNodeForm from './node/intent-node-form.vue'
import ChannelNodeForm from './node/channel-node-form.vue'
import StartNodeForm from './node/start-node-form.vue'
import TemplateNodeForm from './node/template-node-form.vue'
import EndNodeForm from './node/end-node-form.vue'
import WorkflowToolbar from './workflow-toolbar.vue'
import WorkflowNodeLibrary from './workflow-node-library.vue'
import WorkflowContextMenu from './workflow-context-menu.vue'

defineOptions({ name: 'AiWorkflowGraphEditor' })

const props = defineProps<{
  graph?: any // 存量图；不是 Vue Flow 图时使用默认图
  fullscreen?: boolean // 设计页是否全屏，由设计页控制
}>()

const emit = defineEmits<{
  ready: [] // 画布加载完成：此时 getData 取到的图可以作为「未修改」的基准
  change: [] // 图有变化（已防抖）：用于设计页的自动保存
  'toggle-fullscreen': [] // 切换全屏
  'debug-node': [nodeId: string] // 单节点试跑：由设计页打开试跑弹窗
}>()

const FLOW_ID = 'ai-workflow-graph-editor' // Vue Flow 实例编号，与运行回放画布隔离
const MIN_ZOOM = 0.2 // 最小缩放
const MAX_ZOOM = 1.6 // 最大缩放
const NODE_WIDTH = 220 // 节点卡片的宽度，节点还没有量出尺寸时使用
const NODE_HEIGHT = 90 // 节点卡片的大致高度，节点还没有量出尺寸时使用
const NODE_GAP = { x: 80, y: 36 } // 插入、添加节点时与相邻节点的间距
const CHANGE_DEBOUNCE_MS = 400 // 图变化后，隔多久记录一步撤销并通知设计页
const NODE_TYPES = [
  AiWorkflowNodeTypeEnum.START,
  AiWorkflowNodeTypeEnum.TEMPLATE,
  AiWorkflowNodeTypeEnum.LLM,
  AiWorkflowNodeTypeEnum.KNOWLEDGE,
  AiWorkflowNodeTypeEnum.CONDITION,
  AiWorkflowNodeTypeEnum.HTTP,
  AiWorkflowNodeTypeEnum.CODE,
  AiWorkflowNodeTypeEnum.AGENT,
  AiWorkflowNodeTypeEnum.SEARCH,
  AiWorkflowNodeTypeEnum.CONFIRM,
  AiWorkflowNodeTypeEnum.IMAGE,
  AiWorkflowNodeTypeEnum.OCR,
  AiWorkflowNodeTypeEnum.ASR,
  AiWorkflowNodeTypeEnum.SPEECH,
  AiWorkflowNodeTypeEnum.VIDEO,
  AiWorkflowNodeTypeEnum.MUSIC,
  AiWorkflowNodeTypeEnum.MINDMAP,
  AiWorkflowNodeTypeEnum.MCP,
  AiWorkflowNodeTypeEnum.TOOL,
  AiWorkflowNodeTypeEnum.INTENT,
  AiWorkflowNodeTypeEnum.CHANNEL,
  AiWorkflowNodeTypeEnum.END
] // 画布支持的节点类型：每种类型注册一个节点卡片插槽；循环用容器卡片单独注册

const message = useMessage()
const {
  fitView,
  findNode,
  nodes,
  edges,
  viewport,
  addNodes,
  addEdges,
  setNodes,
  setEdges,
  removeNodes,
  removeEdges,
  onEdgesChange,
  zoomIn,
  zoomOut,
  zoomTo,
  screenToFlowCoordinate,
  updateNodeInternals
} = useVueFlow(FLOW_ID)

const containerRef = ref<HTMLElement>() // 编辑器容器：浮层的定位基准

/** 节点类型名称；未知类型显示类型本身 */
function nodeTypeLabelOf(type: string) {
  return AiWorkflowNodeTypeLabels[type] || type
}

/** 节点是否可删除：开始、结束节点不可删除 */
function isRemovable(type: string) {
  return WORKFLOW_ADDABLE_NODE_TYPES.includes(type)
}

/** 把图转成 Vue Flow 的节点、连线；边编号统一为不含特殊字符的 edge_N */
function buildFlowGraph(graph: WorkflowGraph) {
  return {
    // 循环：容器带宽高，不能按 Backspace 删除（避免留下体内节点）；体内节点拖到边缘时容器自动扩大
    nodes: sortParentNodesFirst(graph.nodes).map((node: WorkflowGraphNode) => ({
      id: node.id,
      type: node.type,
      position: node.position || { x: 0, y: 0 },
      data: { ...node.data, config: node.data?.config || {} },
      deletable: isRemovable(node.type) && node.type !== AiWorkflowNodeTypeEnum.LOOP,
      ...(node.type === AiWorkflowNodeTypeEnum.LOOP ? { style: getWorkflowLoopStyle(node) } : {}),
      ...(node.parentNode ? { parentNode: node.parentNode, expandParent: true } : {})
    })),
    edges: normalizeEdgeIds(graph.edges || []).map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle || undefined
    }))
  }
}
const initialGraph = buildFlowGraph(
  isVueFlowGraph(props.graph)
    ? JSON.parse(JSON.stringify(props.graph))
    : createDefaultWorkflowGraph()
) // 初始图：深拷贝存量图，避免直接修改外部数据；只在创建时读取一次，之后以 Vue Flow 内部状态为准

const selectedId = ref<string>() // 选中的节点编号，右侧面板编辑该节点
const graphErrors = ref<WorkflowGraphError[]>([]) // 最近一次校验的错误，用于标记节点、连线
const runStatusMap = ref<Record<string, number>>({}) // 最近一次运行中各节点的状态，用于画布着色；连线变化后不清除，以便对照
const selectedNode = computed(() => (selectedId.value ? findNode(selectedId.value) : undefined)) // 选中的节点；已删除时为空
const selectedMeta = computed(() => getWorkflowNodeMeta(selectedNode.value?.type)) // 选中节点的展示信息：配置面板标题的颜色、图标、说明

const SUMMARY_MODEL_TYPES = [
  AiModelTypeEnum.CHAT,
  AiModelTypeEnum.IMAGE,
  AiModelTypeEnum.VOICE,
  AiModelTypeEnum.VIDEO,
  AiModelTypeEnum.MUSIC,
  AiModelTypeEnum.OCR,
  AiModelTypeEnum.ASR
] // 节点卡片摘要中需要模型名称的模型类型：对话（大模型、思维导图）、图片及多媒体节点

/** 模型、知识库、Agent、MCP、工具、消息渠道名称，用于节点卡片摘要 */
const modelNames = ref(new Map<number, string>())
const knowledgeNames = ref(new Map<number, string>())
const agentNames = ref(new Map<number, string>())
const mcpNames = ref(new Map<number, string>())
const toolNames = ref(new Map<number, string>())
const channelNames = ref(new Map<number, string>())

/** 节点卡片摘要：选择了模型、知识库、Agent、MCP、工具、消息渠道的节点显示其名称，其它节点按配置生成 */
function summaryOf(type: string, config: Record<string, any>) {
  return [
    AiWorkflowNodeTypeEnum.LLM,
    AiWorkflowNodeTypeEnum.KNOWLEDGE,
    AiWorkflowNodeTypeEnum.AGENT,
    AiWorkflowNodeTypeEnum.IMAGE,
    AiWorkflowNodeTypeEnum.OCR,
    AiWorkflowNodeTypeEnum.ASR,
    AiWorkflowNodeTypeEnum.SPEECH,
    AiWorkflowNodeTypeEnum.VIDEO,
    AiWorkflowNodeTypeEnum.MUSIC,
    AiWorkflowNodeTypeEnum.MINDMAP,
    AiWorkflowNodeTypeEnum.MCP,
    AiWorkflowNodeTypeEnum.TOOL,
    AiWorkflowNodeTypeEnum.INTENT,
    AiWorkflowNodeTypeEnum.CHANNEL
  ].includes(type)
    ? summarizeWorkflowExtraNode(type, config, {
        models: modelNames.value,
        knowledges: knowledgeNames.value,
        agents: agentNames.value,
        mcps: mcpNames.value,
        tools: toolNames.value,
        channels: channelNames.value
      })
    : summarizeWorkflowNode(type, config)
}

/** 沿连线逆向可达的节点编号，不含自身 */
function collectUpstreamIds(id: string, visited: Set<string>) {
  const queue = [id]
  while (queue.length > 0) {
    const current = queue.shift()!
    edges.value.forEach((edge) => {
      if (edge.target === current && !visited.has(edge.source)) {
        visited.add(edge.source)
        queue.push(edge.source)
      }
    })
  }
}

/**
 * 选中节点的上游节点（沿连线逆向可达），只有它们的输出可能被引用。
 * 循环体内的节点：另含所在循环（item、index）与循环之前的节点；循环节点：另含体内节点（用于输出）
 */
const upstreamNodes = computed(() => {
  const id = selectedId.value
  const selected = id ? findNode(id) : undefined
  if (!id || !selected) {
    return []
  }
  const visited = new Set<string>()
  collectUpstreamIds(id, visited)
  if (selected.parentNode) {
    visited.add(selected.parentNode)
    collectUpstreamIds(selected.parentNode, visited)
  } else if (selected.type === AiWorkflowNodeTypeEnum.LOOP) {
    nodes.value.filter((node) => node.parentNode === id).forEach((node) => visited.add(node.id))
  }
  // 循环自身：只在体内节点、循环的输出中可以引用 item、index
  if (selected.type === AiWorkflowNodeTypeEnum.LOOP) {
    visited.add(id)
  } else {
    visited.delete(id)
  }
  return nodes.value.filter((node) => visited.has(node.id))
})

/** 节点的输出字段；循环在体内与自身的输出中（inside）为 item、index，循环之后为各输出与 count */
function outputFieldsOf(node: GraphNode, inside = false): string[] {
  if (node.type === AiWorkflowNodeTypeEnum.LOOP) {
    return inside ? WORKFLOW_LOOP_ITEM_FIELDS : getWorkflowLoopOutputFields(node.data.config)
  }
  if (node.type === AiWorkflowNodeTypeEnum.CONFIRM) {
    return getWorkflowConfirmOutputFields(node.data.config)
  }
  if (node.type === AiWorkflowNodeTypeEnum.START) {
    return (node.data.config.parameters || [])
      .map((item: WorkflowStartParameter) => item.name?.trim())
      .filter((name?: string) => !!name)
  }
  if (node.type === AiWorkflowNodeTypeEnum.TEMPLATE) {
    return [WORKFLOW_TEMPLATE_OUTPUT_KEY]
  }
  if (node.type === AiWorkflowNodeTypeEnum.CODE) {
    // JS 代码：取代码中 return 对象的字段，识别不到时可手动填写
    return getWorkflowCodeOutputFields(node.data.config.code)
  }
  // 大模型、Agent 开启结构化输出时，多出 structured.<属性>
  return [
    ...(WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS[node.type] || []),
    ...getWorkflowStructuredOutputFields(node.data.config)
  ]
}

/** 可引用变量；条件、并行分支内的节点能否在汇合后引用，由后端校验 */
const references = computed(() => {
  const selected = selectedNode.value
  return upstreamNodes.value.flatMap((node: GraphNode) =>
    outputFieldsOf(node, selected?.parentNode === node.id || selected?.id === node.id).map(
      (field) => `{{${node.id}.${field}}}`
    )
  )
})

const selectedOutputs = computed(() => {
  const node = selectedNode.value
  if (!node || node.type === AiWorkflowNodeTypeEnum.END) {
    return []
  }
  return outputFieldsOf(node).map((field) => `{{${node.id}.${field}}}`)
}) // 选中节点的输出变量：下游节点可以引用的字段；结束节点没有

const { copy } = useClipboard({ legacy: true })

/** 复制输出变量的引用 */
async function handleCopyReference(reference: string) {
  await copy(reference)
  message.success(`已复制 ${reference}`)
}

/**
 * 连线规则（只做明确非法的提前拦截）：不允许自连、重复连线；条件分支、意图识别的每个出口只能连一条边。
 * 普通节点可多条出边（并行分叉），节点可多条入边（汇合）；分叉、汇合是否合法由后端完整校验并标红
 */
function outgoingConflict(source: string, target: string, sourceHandle?: string | null) {
  const sameHandle = (edge: { sourceHandle?: string | null }) =>
    (edge.sourceHandle || null) === (sourceHandle || null)
  if (isWorkflowRouteNode(findNode(source)?.type)) {
    return edges.value.some((edge) => edge.source === source && sameHandle(edge))
      ? '条件分支、意图识别的每个出口只能连一条线'
      : undefined
  }
  return edges.value.some(
    (edge) => edge.source === source && edge.target === target && sameHandle(edge)
  )
    ? '这两个节点之间已有连线'
    : undefined
}

/** 拖拽时只拦截自连；出边冲突在 handleConnect 中提示原因 */
function isValidConnection(connection: Connection) {
  return connection.source !== connection.target
}

/** 连线：编号使用 edge_N；条件节点记录 sourceHandle */
function handleConnect({ source, target, sourceHandle }: Connection) {
  // 循环体内的节点只能与同一循环内的节点连线；循环通过自身连接前后节点
  if ((findNode(source)?.parentNode || null) !== (findNode(target)?.parentNode || null)) {
    message.warning('循环体内的节点只能与同一循环内的节点连线')
    return
  }
  const conflict = outgoingConflict(source, target, sourceHandle)
  if (conflict) {
    message.warning(conflict)
    return
  }
  addEdges({
    id: nextEdgeId(edges.value.map((edge) => edge.id)),
    source,
    target,
    sourceHandle: sourceHandle || undefined
  })
}

/** 添加节点的目标循环：选中循环或循环体内的节点时，新节点放进该循环（循环不能嵌套） */
const targetLoopId = computed(() => {
  const node = selectedNode.value
  if (!node) {
    return undefined
  }
  return node.type === AiWorkflowNodeTypeEnum.LOOP ? node.id : node.parentNode || undefined
})

const locked = ref(false) // 画布锁定：不能拖动、连线、删除、添加节点
const libraryOpen = ref(false) // 工具栏打开的节点库
const addPoint = ref<{ x: number; y: number }>() // 从画布右键「添加节点」打开节点库时右键的画布坐标，新节点放在这里

/** 节点的宽高：还没有量出尺寸时用卡片的默认尺寸 */
function sizeOf(node: GraphNode) {
  return {
    width: node.dimensions?.width || NODE_WIDTH,
    height: node.dimensions?.height || NODE_HEIGHT
  }
}

/**
 * 找一个不压住同级节点的位置：从期望位置开始，被占用时往下挪
 *
 * @param position 期望位置：顶层为画布坐标，循环体内相对循环
 * @param loopId 所在的循环；顶层为空
 */
function findFreePosition(position: { x: number; y: number }, loopId?: string) {
  const siblings = nodes.value.filter((node) => (node.parentNode || undefined) === loopId)
  const result = { x: Math.round(position.x), y: Math.round(position.y) }
  const overlapped = () =>
    siblings.find((node) => {
      const size = sizeOf(node)
      return (
        result.x < node.position.x + size.width &&
        result.x + NODE_WIDTH > node.position.x &&
        result.y < node.position.y + size.height &&
        result.y + NODE_HEIGHT > node.position.y
      )
    })
  for (let node = overlapped(); node; node = overlapped()) {
    result.y = Math.round(node.position.y + sizeOf(node).height + NODE_GAP.y)
  }
  return result
}

/**
 * 创建节点并选中
 *
 * @param type 节点类型
 * @param position 位置：顶层为画布坐标，循环体内相对循环
 * @param loopId 放进的循环；循环不能嵌套，类型为循环时忽略
 * @param data 节点数据：创建副本时传入，否则用类型的默认配置
 * @return 节点编号
 */
function createNode(
  type: string,
  position: { x: number; y: number },
  loopId?: string,
  data?: { name?: string; config: Record<string, any> }
) {
  const id = nextWorkflowNodeId(
    type,
    nodes.value.map((node) => node.id)
  )
  const isLoop = type === AiWorkflowNodeTypeEnum.LOOP
  addNodes({
    id,
    type,
    position,
    data: data || { config: createWorkflowNodeConfig(type) },
    deletable: !isLoop,
    ...(isLoop ? { style: getWorkflowLoopStyle({}) } : {}),
    ...(loopId && !isLoop ? { parentNode: loopId, expandParent: true } : {})
  })
  selectedId.value = id
  return id
}

/** 屏幕坐标所在的循环：拖拽到循环容器里的节点放进该循环 */
function findLoopAt(point: { x: number; y: number }) {
  return nodes.value.find((node) => {
    if (node.type !== AiWorkflowNodeTypeEnum.LOOP) {
      return false
    }
    const size = sizeOf(node)
    return (
      point.x >= node.position.x &&
      point.x <= node.position.x + size.width &&
      point.y >= node.position.y &&
      point.y <= node.position.y + size.height
    )
  })
}

/** 从节点库点击添加：目标为循环时放进循环体，排在已有体内节点右侧；否则放在画布可见区域的中间，由用户连线 */
function handleAddNode(type: string) {
  if (locked.value) {
    return
  }
  const loopId = type === AiWorkflowNodeTypeEnum.LOOP ? undefined : targetLoopId.value
  if (loopId) {
    const children = nodes.value.filter((node) => node.parentNode === loopId)
    const maxX = Math.max(
      WORKFLOW_LOOP_BODY_OFFSET.x - 260,
      ...children.map((node) => node.position.x)
    )
    createNode(type, { x: maxX + 260, y: WORKFLOW_LOOP_BODY_OFFSET.y }, loopId)
    return
  }
  const rect = containerRef.value!.getBoundingClientRect()
  const center =
    addPoint.value ||
    screenToFlowCoordinate({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  addPoint.value = undefined
  createNode(
    type,
    findFreePosition({ x: center.x - NODE_WIDTH / 2, y: center.y - NODE_HEIGHT / 2 })
  )
}

/** 从节点库拖拽到画布：放在松手的位置；落在循环容器里时放进该循环 */
function handleDrop(event: DragEvent) {
  const type = event.dataTransfer?.getData(WORKFLOW_NODE_DRAG_DATA_TYPE)
  if (!type || locked.value || !WORKFLOW_ADDABLE_NODE_TYPES.includes(type)) {
    return
  }
  event.preventDefault()
  const point = screenToFlowCoordinate({ x: event.clientX, y: event.clientY })
  const loop = type === AiWorkflowNodeTypeEnum.LOOP ? undefined : findLoopAt(point)
  createNode(
    type,
    loop
      ? {
          x: Math.round(point.x - loop.position.x),
          y: Math.round(Math.max(point.y - loop.position.y, WORKFLOW_LOOP_BODY_OFFSET.y))
        }
      : { x: Math.round(point.x - NODE_WIDTH / 2), y: Math.round(point.y - NODE_HEIGHT / 2) },
    loop?.id
  )
}

const insertState = ref<{
  nodeId: string // 来源节点编号
  handleId?: string // 来源出口：条件分支、意图识别的出口编号，普通节点为空
  loopId?: string // 所在的循环
  x: number // 节点库相对编辑器容器的横坐标
  y: number // 节点库相对编辑器容器的纵坐标
}>() // 从连接点旁的「+」插入节点
const insertLibraryRef = ref<InstanceType<typeof WorkflowNodeLibrary>>()

/** 打开「插入节点」的节点库：显示在「+」的右侧，超出编辑器时往回收 */
function openInsert(nodeId: string, handleId: string | undefined, anchor: HTMLElement) {
  const source = findNode(nodeId)
  if (!source || locked.value) {
    return
  }
  const container = containerRef.value!.getBoundingClientRect()
  const rect = anchor.getBoundingClientRect()
  const LIBRARY_SIZE = { width: 292, height: 560 }
  insertState.value = {
    nodeId,
    handleId,
    loopId: source.parentNode || undefined,
    x: Math.max(
      8,
      Math.min(rect.right - container.left + 8, container.width - LIBRARY_SIZE.width - 8)
    ),
    y: Math.max(
      8,
      Math.min(rect.top - container.top - 40, container.height - LIBRARY_SIZE.height - 8)
    )
  }
  libraryOpen.value = false
}

/**
 * 在来源节点的出口后面插入节点
 *
 * 1. 这个出口原来只连了一个节点：新节点插到两者之间，原来的下游整体右移，给新节点腾出位置
 * 2. 这个出口没有连线，或已经分叉成多条：新节点接在来源节点后面，作为新的一条分支
 */
function handleInsertNode(type: string) {
  const state = insertState.value
  const source = state ? findNode(state.nodeId) : undefined
  insertState.value = undefined
  if (!state || !source) {
    return
  }
  const outgoing = edges.value.filter(
    (edge) => edge.source === source.id && (edge.sourceHandle || undefined) === state.handleId
  )
  const next = outgoing.length === 1 ? findNode(outgoing[0].target) : undefined
  const sameScope = (node: GraphNode) => (node.parentNode || undefined) === state.loopId
  const expected = {
    x: source.position.x + sizeOf(source).width + NODE_GAP.x,
    y: source.position.y
  }
  let position = expected
  if (next && sameScope(next)) {
    // 1.1 原来的下游整体右移一个节点的位置
    const shift = Math.max(0, expected.x + NODE_WIDTH + NODE_GAP.x - next.position.x)
    nodes.value
      .filter((node) => sameScope(node) && node.position.x >= next.position.x)
      .forEach((node) => (node.position = { x: node.position.x + shift, y: node.position.y }))
  } else {
    position = findFreePosition(expected, state.loopId)
  }
  const id = createNode(type, position, state.loopId)

  // 2. 连线：来源 → 新节点；插到两者之间时，新节点 → 原来的下游（新节点是条件分支、意图识别时走它的第一个出口）
  if (next) {
    removeEdges(outgoing.map((edge) => edge.id))
  }
  addEdges({
    id: nextEdgeId(edges.value.map((edge) => edge.id)),
    source: source.id,
    target: id,
    sourceHandle: state.handleId
  })
  if (next) {
    const created = findNode(id)!
    addEdges({
      id: nextEdgeId(edges.value.map((edge) => edge.id)),
      source: id,
      target: next.id,
      sourceHandle: getWorkflowRouteHandles(type, created.data.config)[0]?.id
    })
  }
}

/** 节点能否创建副本：开始、结束、循环不能复制 */
function isDuplicable(type?: string) {
  return !!type && isRemovable(type) && type !== AiWorkflowNodeTypeEnum.LOOP
}

/** 创建副本：复制节点的名称与配置，放在原节点的右下方 */
function handleDuplicateNode(nodeId: string) {
  const node = findNode(nodeId)
  if (!node || !isDuplicable(node.type) || locked.value) {
    return
  }
  createNode(
    node.type,
    findFreePosition(
      { x: node.position.x + 40, y: node.position.y + 40 },
      node.parentNode || undefined
    ),
    node.parentNode || undefined,
    JSON.parse(
      JSON.stringify({
        ...(node.data.name?.trim() ? { name: node.data.name.trim() } : {}),
        config: node.data.config
      })
    )
  )
}

/** 删除节点，相连的边一并删除；循环连同体内节点一起删除 */
function removeNode(nodeId?: string) {
  const node = nodeId ? findNode(nodeId) : undefined
  if (node && isRemovable(node.type) && !locked.value) {
    // 循环禁用了 Backspace 删除（不会连带体内节点），removeNodes 同样跳过 deletable=false，这里先放开
    node.deletable = true
    removeNodes([node.id], true, true)
    if (selectedId.value === node.id) {
      selectedId.value = undefined
    }
  }
}

/** 删除选中的节点 */
function handleRemoveNode() {
  removeNode(selectedId.value)
}

/** 条件分支删除分支、意图识别删除意图后，删除该出口的连线 */
function handleRemoveHandle(handleId: string) {
  const nodeId = selectedId.value
  removeEdges(
    edges.value
      .filter((edge) => edge.source === nodeId && edge.sourceHandle === handleId)
      .map((edge) => edge.id)
  )
}

/** 导出节点配置：开始节点的参数名去掉首尾空格，与运行时填写、后端校验的参数名一致 */
function exportConfig(node: { type?: string; data: { config: Record<string, any> } }) {
  const config = node.data.config
  if (node.type !== AiWorkflowNodeTypeEnum.START || !Array.isArray(config.parameters)) {
    return config
  }
  return {
    ...config,
    parameters: config.parameters.map((item: WorkflowStartParameter) => ({
      ...item,
      name: item.name?.trim() ?? ''
    }))
  }
}

/** 导出图：只保留后端需要的 id、type、position、data 与边的 id、source、target、sourceHandle */
function getData(): WorkflowGraph {
  return JSON.parse(
    JSON.stringify({
      nodes: nodes.value.map((node) => ({
        id: node.id,
        type: node.type,
        position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
        data: node.data.name?.trim()
          ? { name: node.data.name.trim(), config: exportConfig(node) }
          : { config: exportConfig(node) },
        // 循环体内的节点：所在循环，position 相对循环；循环：容器宽高
        ...(node.parentNode ? { parentNode: node.parentNode } : {}),
        ...(node.type === AiWorkflowNodeTypeEnum.LOOP
          ? {
              width: Math.round(node.dimensions.width),
              height: Math.round(node.dimensions.height)
            }
          : {})
      })),
      edges: edges.value.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        ...(edge.sourceHandle ? { sourceHandle: edge.sourceHandle } : {})
      }))
    })
  )
}

/** 节点的校验错误：用于节点卡片标红和右侧面板展示 */
function errorsOf(nodeId: string) {
  return graphErrors.value.filter((item) => item.nodeId === nodeId)
}

/** 标记校验错误：出错节点、连线标红，并选中第一个出错节点；传空数组清除标记 */
function markErrors(errors: WorkflowGraphError[]) {
  graphErrors.value = errors
  const errorEdgeIds = new Set(errors.map((item) => item.edgeId).filter(Boolean))
  edges.value.forEach((edge) => {
    edge.style = errorEdgeIds.has(edge.id)
      ? { stroke: 'var(--el-color-danger)', strokeWidth: 2 }
      : undefined
  })
  const firstNodeId = errors.find((item) => item.nodeId && findNode(item.nodeId))?.nodeId
  if (firstNodeId) {
    selectedId.value = firstNodeId
  }
}

/** 选中节点，用于从错误列表定位 */
function selectNode(nodeId: string) {
  if (findNode(nodeId)) {
    selectedId.value = nodeId
  }
}

/** 设置节点运行状态：nodeKey → 节点运行状态，由运行抽屉每次轮询回传 */
function setRunStatus(statusMap: Record<string, number>) {
  runStatusMap.value = { ...statusMap }
}

// ========== 撤销、重做 ==========

const history = useWorkflowHistory({
  snapshot: () => JSON.stringify(getData()),
  restore: (snapshot) => {
    const graph = buildFlowGraph(JSON.parse(snapshot))
    setNodes(graph.nodes)
    setEdges(graph.edges)
    graphErrors.value = []
    if (selectedId.value && !graph.nodes.some((node) => node.id === selectedId.value)) {
      selectedId.value = undefined
    }
  }
}) // 撤销、重做：以整张图为单位；恢复后选中的节点不存在时取消选中

const initialized = ref(false) // 画布首次加载完成：之后才记录撤销、通知变化
/** 画布加载完成：首次适应画布，并以此时的图作为撤销的起点（之后新增节点也会触发，不再处理） */
function handleNodesInitialized() {
  if (initialized.value) {
    return
  }
  fitView({ padding: 0.2, maxZoom: 1 })
  history.reset()
  initialized.value = true
  emit('ready')
}

/** 快捷键：Ctrl / ⌘ + Z 撤销，Ctrl / ⌘ + Shift + Z、Ctrl + Y 重做；焦点在输入框、弹窗里时不处理 */
function handleKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (
    locked.value ||
    !(event.ctrlKey || event.metaKey) ||
    !target ||
    !(target === document.body || containerRef.value?.contains(target)) ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    target.isContentEditable
  ) {
    return
  }
  const key = event.key.toLowerCase()
  if (key === 'z') {
    event.preventDefault()
    event.shiftKey ? history.redo() : history.undo()
  } else if (key === 'y') {
    event.preventDefault()
    history.redo()
  }
}

// ========== 工具栏：定位、适应画布、锁定、自动排版、全屏 ==========

/** 自动排版：按连线从左到右分层排开，循环容器按体内节点调整大小，然后适应画布 */
async function handleAutoLayout() {
  const result = layoutWorkflowGraph(
    nodes.value.map((node) => ({
      id: node.id,
      type: node.type,
      parentNode: node.parentNode || undefined,
      position: node.position,
      ...sizeOf(node)
    })),
    edges.value
  )
  nodes.value.forEach((node) => {
    const size = result.sizes.get(node.id)
    if (size) {
      node.style = getWorkflowLoopStyle(size)
    }
    const position = result.positions.get(node.id)
    if (position) {
      node.position = position
    }
  })
  await nextTick()
  updateNodeInternals(nodes.value.map((node) => node.id))
  fitView({ padding: 0.2, maxZoom: 1, duration: 200 })
}

/** 定位：把选中的节点移到画布中间；没有选中时定位到开始节点 */
function handleLocate() {
  const node =
    selectedNode.value || nodes.value.find((item) => item.type === AiWorkflowNodeTypeEnum.START)
  if (node) {
    fitView({ nodes: [node.id], padding: 2, maxZoom: 1, duration: 200 })
  }
}

/** 工具栏操作 */
function handleToolbarAction(action: WorkflowToolbarAction) {
  switch (action) {
    case 'library':
      libraryOpen.value = !libraryOpen.value
      addPoint.value = undefined
      insertState.value = undefined
      break
    case 'locate':
      handleLocate()
      break
    case 'fit':
      fitView({ padding: 0.2, maxZoom: 1, duration: 200 })
      break
    case 'lock':
      locked.value = !locked.value
      if (locked.value) {
        libraryOpen.value = false
        insertState.value = undefined
      }
      break
    case 'undo':
      history.undo()
      break
    case 'redo':
      history.redo()
      break
    case 'layout':
      handleAutoLayout()
      break
    case 'fullscreen':
      emit('toggle-fullscreen')
      break
  }
}

// ========== 右键菜单 ==========

const contextMenu = ref<{
  x: number // 相对编辑器容器的横坐标
  y: number // 相对编辑器容器的纵坐标
  items: WorkflowContextMenuItem[] // 菜单项
  nodeId?: string // 右键的节点编号
  edgeId?: string // 右键的连线编号
  point?: { x: number; y: number } // 画布空白处右键的画布坐标：「添加节点」放在这里
}>() // 右键菜单：画布空白处没有节点、连线编号

/** 打开右键菜单：超出编辑器右侧、底部时往回收 */
function openContextMenu(
  event: MouseEvent | TouchEvent,
  items: WorkflowContextMenuItem[],
  target: { nodeId?: string; edgeId?: string } = {}
) {
  if (!(event instanceof MouseEvent)) {
    return
  }
  event.preventDefault()
  const container = containerRef.value!.getBoundingClientRect()
  const MENU_SIZE = { width: 160, height: 32 * items.length + 16 }
  contextMenu.value = {
    x: Math.max(0, Math.min(event.clientX - container.left, container.width - MENU_SIZE.width)),
    y: Math.max(0, Math.min(event.clientY - container.top, container.height - MENU_SIZE.height)),
    items,
    ...target,
    point: screenToFlowCoordinate({ x: event.clientX, y: event.clientY })
  }
  insertState.value = undefined
}

/** 节点的右键菜单：单节点试跑、创建副本、删除；同时选中这个节点 */
function handleNodeContextMenu({ event, node }: NodeMouseEvent) {
  selectedId.value = node.id
  openContextMenu(
    event,
    [
      {
        key: 'debug-node',
        label: '单节点试跑',
        icon: 'ep:video-play',
        disabled: WORKFLOW_DEBUG_UNSUPPORTED_NODE_TYPES.includes(node.type)
      },
      {
        key: 'duplicate',
        divided: true,
        label: '创建副本',
        icon: 'ep:copy-document',
        disabled: locked.value || !isDuplicable(node.type)
      },
      { key: 'locate', label: '定位到这个节点', icon: 'ep:aim' },
      {
        key: 'remove-node',
        label: '删除节点',
        icon: 'ep:delete',
        danger: true,
        divided: true,
        disabled: locked.value || !isRemovable(node.type)
      }
    ],
    { nodeId: node.id }
  )
}

/** 连线的右键菜单：删除 */
function handleEdgeContextMenu({ event, edge }: EdgeMouseEvent) {
  openContextMenu(
    event,
    [
      {
        key: 'remove-edge',
        label: '删除连线',
        icon: 'ep:delete',
        danger: true,
        disabled: locked.value
      }
    ],
    { edgeId: edge.id }
  )
}

/** 画布空白处的右键菜单：添加节点、适应画布、自动排版、撤销、重做 */
function handlePaneContextMenu(event: MouseEvent) {
  openContextMenu(event, [
    { key: 'add', label: '添加节点', icon: 'ep:plus', disabled: locked.value },
    { key: 'fit', label: '适应画布', icon: 'ep:scale-to-original', divided: true },
    { key: 'layout', label: '自动排版', icon: 'ep:grid', disabled: locked.value },
    {
      key: 'undo',
      label: '撤销',
      icon: 'ep:refresh-left',
      divided: true,
      disabled: locked.value || !history.canUndo.value
    },
    {
      key: 'redo',
      label: '重做',
      icon: 'ep:refresh-right',
      disabled: locked.value || !history.canRedo.value
    }
  ])
}

/** 选择右键菜单项 */
function handleContextMenuSelect(key: string) {
  const menu = contextMenu.value
  contextMenu.value = undefined
  if (!menu) {
    return
  }
  switch (key) {
    case 'debug-node':
      emit('debug-node', menu.nodeId!)
      break
    case 'duplicate':
      handleDuplicateNode(menu.nodeId!)
      break
    case 'locate':
      handleLocate()
      break
    case 'remove-node':
      removeNode(menu.nodeId)
      break
    case 'remove-edge':
      removeEdges([menu.edgeId!])
      break
    case 'add':
      libraryOpen.value = true
      addPoint.value = menu.point
      break
    default:
      handleToolbarAction(key as WorkflowToolbarAction)
  }
}

/** 点击画布空白处：取消选中，收起右键菜单 */
function handlePaneClick() {
  selectedId.value = undefined
  contextMenu.value = undefined
}

/** 加载节点卡片摘要用到的模型、知识库、Agent、MCP、工具、消息渠道名称 */
async function getSummaryNames() {
  const [modelLists, knowledges, agents, mcps, tools, channels] = await Promise.all([
    Promise.all(
      SUMMARY_MODEL_TYPES.map((type) => getSimpleModelList(type).catch((): AiModelRespVO[] => []))
    ),
    getSimpleKnowledgeList().catch((): AiKnowledgeRespVO[] => []),
    getSimpleAgentList().catch((): AiAgentRespVO[] => []),
    getSimpleMcpList().catch((): AiMcpRespVO[] => []),
    getSimpleToolList().catch((): AiToolRespVO[] => []),
    getSimpleChannelList().catch((): AiChannelRespVO[] => [])
  ])
  modelNames.value = new Map(modelLists.flat().map((item) => [item.id, item.name]))
  knowledgeNames.value = new Map(knowledges.map((item) => [item.id, item.name]))
  agentNames.value = new Map(agents.map((item) => [item.id, item.name]))
  mcpNames.value = new Map(mcps.map((item) => [item.id, item.name]))
  toolNames.value = new Map(tools.map((item) => [item.id, item.name]))
  channelNames.value = new Map(channels.map((item) => [item.id, item.name]))
}

/** 节点卡片的操作：从连接点插入节点、单节点试跑 */
provide(WORKFLOW_NODE_CARD_ACTIONS_KEY, {
  openInsert,
  openDebug: (nodeId) => emit('debug-node', nodeId)
})

/** 关闭节点库时，清除右键「添加节点」记录的位置 */
watch(libraryOpen, (open) => {
  if (!open) {
    addPoint.value = undefined
  }
})

/** 图有变化：记录一步撤销，并通知设计页（用于自动保存） */
watchDebounced(
  () => (initialized.value ? JSON.stringify(getData()) : ''),
  (_value, oldValue) => {
    if (!oldValue) {
      return
    }
    history.record()
    emit('change')
  },
  { debounce: CHANGE_DEBOUNCE_MS }
)

/** 连线被删除后，清除其错误样式引用 */
onEdgesChange(() => {
  if (graphErrors.value.some((item) => item.edgeId)) {
    graphErrors.value = graphErrors.value.filter(
      (item) => !item.edgeId || edges.value.some((edge) => edge.id === item.edgeId)
    )
  }
})

onClickOutside(insertLibraryRef, () => (insertState.value = undefined))
useEventListener(window, 'keydown', handleKeydown)

/** 初始化 */
onMounted(getSummaryNames)

/** 供设计页读取图、标记校验错误、定位节点、回显运行状态 */
defineExpose({ getData, markErrors, selectNode, setRunStatus })
</script>

<template>
  <div ref="containerRef" class="relative h-full w-full overflow-hidden">
    <!-- 画布：铺满整个编辑器，工具栏、节点库、配置面板都浮在上面 -->
    <div class="h-full w-full" data-testid="workflow-canvas" @dragover.prevent @drop="handleDrop">
      <VueFlow
        :id="FLOW_ID"
        :nodes="initialGraph.nodes"
        :edges="initialGraph.edges"
        :default-edge-options="{ markerEnd: MarkerType.ArrowClosed }"
        :is-valid-connection="isValidConnection"
        :min-zoom="MIN_ZOOM"
        :max-zoom="MAX_ZOOM"
        :nodes-draggable="!locked"
        :nodes-connectable="!locked"
        :delete-key-code="locked ? null : 'Backspace'"
        @connect="handleConnect"
        @node-click="({ node }) => (selectedId = node.id)"
        @pane-click="handlePaneClick"
        @nodes-initialized="handleNodesInitialized"
        @node-context-menu="handleNodeContextMenu"
        @edge-context-menu="handleEdgeContextMenu"
        @pane-context-menu="handlePaneContextMenu"
      >
        <Background :gap="20" :size="1" />
        <template
          v-for="nodeType in NODE_TYPES"
          :key="nodeType"
          #[`node-${nodeType}`]="{ id, data, selected }"
        >
          <WorkflowNodeCard
            :id="id"
            :type="nodeType"
            :label="getWorkflowNodeLabel({ type: nodeType, data })"
            :summary="summaryOf(nodeType, data.config)"
            :config="data.config"
            :selected="selected"
            :invalid="errorsOf(id).length > 0"
            :run-status="runStatusMap[id]"
          />
        </template>
        <!-- 循环：容器节点，体内节点为其子节点 -->
        <template #node-loop="{ id, data, selected }">
          <LoopNodeCard
            :id="id"
            :label="getWorkflowNodeLabel({ type: AiWorkflowNodeTypeEnum.LOOP, data })"
            :summary="summaryOf(AiWorkflowNodeTypeEnum.LOOP, data.config)"
            :selected="selected"
            :invalid="errorsOf(id).length > 0"
            :run-status="runStatusMap[id]"
          />
        </template>
      </VueFlow>
    </div>

    <!-- 左侧工具栏 -->
    <WorkflowToolbar
      class="absolute left-12px top-12px z-10"
      :library-open="libraryOpen"
      :locked="locked"
      :can-undo="history.canUndo.value"
      :can-redo="history.canRedo.value"
      :fullscreen="fullscreen"
      @action="handleToolbarAction"
    />
    <!-- 节点库：工具栏「添加节点」打开，点击添加到画布，或拖拽到画布 -->
    <WorkflowNodeLibrary
      v-if="libraryOpen"
      class="absolute left-60px top-12px z-20"
      :loop-id="targetLoopId"
      :disabled-types="targetLoopId ? [AiWorkflowNodeTypeEnum.LOOP] : []"
      @add="handleAddNode"
      @close="libraryOpen = false"
    />
    <!-- 节点库：从节点连接点旁的「+」打开，选中的节点插入到这个出口后面 -->
    <WorkflowNodeLibrary
      v-if="insertState"
      ref="insertLibraryRef"
      class="absolute z-20"
      :style="{ left: `${insertState.x}px`, top: `${insertState.y}px` }"
      title="插入节点"
      :loop-id="insertState.loopId"
      :disabled-types="insertState.loopId ? [AiWorkflowNodeTypeEnum.LOOP] : []"
      @add="handleInsertNode"
      @close="insertState = undefined"
    />

    <!-- 缩放 -->
    <div
      class="absolute bottom-12px left-12px z-10 flex items-center border border-solid border-[var(--el-border-color-light)] rounded-8px bg-[var(--el-bg-color-overlay)] p-4px shadow-[var(--el-box-shadow-light)]"
      data-testid="workflow-zoom"
    >
      <el-button link class="!h-24px !w-24px" aria-label="缩小" @click="zoomOut()">
        <Icon icon="ep:minus" />
      </el-button>
      <el-tooltip content="恢复 100%" placement="top" :show-after="300">
        <button
          type="button"
          class="w-48px cursor-pointer border-none bg-transparent text-center text-12px text-[var(--el-text-color-regular)]"
          data-testid="workflow-zoom-value"
          @click="zoomTo(1)"
        >
          {{ Math.round(viewport.zoom * 100) }}%
        </button>
      </el-tooltip>
      <el-button link class="!ml-0 !h-24px !w-24px" aria-label="放大" @click="zoomIn()">
        <Icon icon="ep:plus" />
      </el-button>
    </div>
    <!-- 操作提示：没有选中节点时显示 -->
    <div
      v-if="!selectedNode"
      class="pointer-events-none absolute bottom-16px left-1/2 z-1 text-12px text-[var(--el-text-color-placeholder)] -translate-x-1/2"
    >
      点击节点编辑配置 · 拖拽连接点连线 · 选中节点或连线后按 Backspace 删除 · 右键打开菜单
    </div>

    <!-- 右键菜单 -->
    <WorkflowContextMenu
      v-if="contextMenu"
      :x="contextMenu.x"
      :y="contextMenu.y"
      :items="contextMenu.items"
      @select="handleContextMenuSelect"
      @close="contextMenu = undefined"
    />

    <!-- 节点配置：浮在画布右侧，选中节点时显示 -->
    <div
      v-if="selectedNode"
      class="absolute bottom-12px right-12px top-12px z-10 w-380px flex flex-col overflow-hidden border border-solid border-[var(--el-border-color-light)] rounded-8px bg-[var(--el-bg-color-overlay)] shadow-[var(--el-box-shadow-light)]"
      data-testid="workflow-config-panel"
    >
      <div class="h-3px shrink-0" :style="{ backgroundColor: selectedMeta.color }"></div>
      <div
        class="flex shrink-0 items-center gap-8px border-b border-b-solid border-[var(--el-border-color-lighter)] px-14px py-10px"
      >
        <span
          class="h-28px w-28px flex shrink-0 items-center justify-center rounded-6px text-white"
          :style="{ backgroundColor: selectedMeta.color }"
        >
          <Icon :icon="selectedMeta.icon" :size="16" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="text-14px font-600 leading-20px">
            {{ nodeTypeLabelOf(selectedNode.type) }}
          </div>
          <div
            class="truncate text-12px leading-18px text-[var(--el-text-color-secondary)]"
            :title="selectedMeta.description"
          >
            {{ selectedMeta.description }}
          </div>
        </div>
        <el-tag type="info" size="small">{{ selectedNode.id }}</el-tag>
        <el-button
          link
          aria-label="关闭配置面板"
          data-testid="workflow-config-panel-close"
          @click="selectedId = undefined"
        >
          <Icon icon="ep:close" />
        </el-button>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto px-14px py-12px">
        <!-- 最近一次校验中该节点的错误 -->
        <el-alert
          v-for="(item, index) in errorsOf(selectedNode.id)"
          :key="index"
          class="mb-8px"
          type="error"
          :title="item.message"
          :closable="false"
          show-icon
        />
        <el-input
          v-model="selectedNode.data.name"
          class="mb-12px"
          :placeholder="`节点名称，默认「${nodeTypeLabelOf(selectedNode.type)}」`"
          maxlength="30"
          show-word-limit
          clearable
          data-testid="workflow-node-name"
        />

        <!-- 开始、内容模板、结束 -->
        <StartNodeForm
          v-if="selectedNode.type === AiWorkflowNodeTypeEnum.START"
          :key="`start-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
        />
        <TemplateNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.TEMPLATE"
          :key="`template-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <EndNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.END"
          :key="`end-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <!-- 大模型、知识检索、条件分支 -->
        <LlmNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.LLM"
          :key="`llm-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <KnowledgeNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.KNOWLEDGE"
          :key="`knowledge-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <ConditionNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.CONDITION"
          :key="`condition-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
          @remove-handle="handleRemoveHandle"
        />
        <!-- HTTP 请求、JS 代码、Agent -->
        <HttpNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.HTTP"
          :key="`http-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <CodeNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.CODE"
          :key="`code-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <AgentNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.AGENT"
          :key="`agent-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <!-- 联网搜索、循环、人工确认、生图 -->
        <SearchNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.SEARCH"
          :key="`search-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <LoopNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.LOOP"
          :key="`loop-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <ConfirmNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.CONFIRM"
          :key="`confirm-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <ImageNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.IMAGE"
          :key="`image-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <!-- 文字识别、语音识别、语音合成、生成视频、生成音乐、思维导图 -->
        <FileRecognizeNodeForm
          v-else-if="
            selectedNode.type === AiWorkflowNodeTypeEnum.OCR ||
            selectedNode.type === AiWorkflowNodeTypeEnum.ASR
          "
          :key="`${selectedNode.type}-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :type="selectedNode.type"
          :references="references"
        />
        <SpeechNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.SPEECH"
          :key="`speech-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <VideoNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.VIDEO"
          :key="`video-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <MusicNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.MUSIC"
          :key="`music-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <MindMapNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.MINDMAP"
          :key="`mindmap-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <!-- MCP 调用、工具执行、意图识别、渠道消息 -->
        <McpNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.MCP"
          :key="`mcp-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <ToolNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.TOOL"
          :key="`tool-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <IntentNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.INTENT"
          :key="`intent-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
          @remove-handle="handleRemoveHandle"
        />
        <ChannelNodeForm
          v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.CHANNEL"
          :key="`channel-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <div
          v-if="selectedNode.parentNode"
          class="mt-12px text-12px text-[var(--el-text-color-secondary)]"
        >
          位于循环 {{ selectedNode.parentNode }} 内：只能与同一循环内的节点连线
        </div>

        <div
          v-if="selectedNode.type !== AiWorkflowNodeTypeEnum.START && references.length === 0"
          class="mt-12px text-12px text-[var(--el-text-color-secondary)]"
        >
          连线后可引用上游节点的输出
        </div>

        <!-- 输出变量：下游节点可以引用的字段，点击复制引用 -->
        <div
          v-if="selectedOutputs.length > 0"
          class="mt-16px border-t border-t-solid border-[var(--el-border-color-lighter)] pt-12px"
          data-testid="workflow-node-outputs"
        >
          <div class="mb-8px text-13px font-600">输出变量</div>
          <div class="flex flex-wrap gap-6px">
            <el-tooltip
              v-for="item in selectedOutputs"
              :key="item"
              content="点击复制引用"
              placement="top"
              :show-after="300"
            >
              <el-tag class="cursor-pointer" type="info" @click="handleCopyReference(item)">
                {{ item }}
              </el-tag>
            </el-tooltip>
          </div>
        </div>
        <el-button
          v-if="isRemovable(selectedNode.type)"
          class="mt-16px"
          type="danger"
          plain
          :disabled="locked"
          @click="handleRemoveNode"
        >
          删除节点
        </el-button>
      </div>
    </div>
  </div>
</template>
