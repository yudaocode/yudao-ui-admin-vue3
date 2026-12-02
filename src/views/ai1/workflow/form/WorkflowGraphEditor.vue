<!-- AI 工作流：Vue Flow 图编辑器。节点配置保存在 data.config，条件节点的出边用 sourceHandle 区分分支 -->
<template>
  <div class="flex h-full w-full">
    <div class="relative min-w-0 flex-1">
      <VueFlow
        :id="FLOW_ID"
        :nodes="initialGraph.nodes"
        :edges="initialGraph.edges"
        :default-edge-options="{ markerEnd: MarkerType.ArrowClosed }"
        :is-valid-connection="isValidConnection"
        :min-zoom="0.2"
        :max-zoom="1.6"
        @connect="handleConnect"
        @node-click="({ node }) => (selectedId = node.id)"
        @pane-click="selectedId = undefined"
        @nodes-initialized="fitView({ padding: 0.2, maxZoom: 1 })"
      >
        <Background :gap="20" :size="1" />
        <Panel position="top-left">
          <el-dropdown trigger="click" @command="handleAddNode">
            <el-button type="primary" plain>
              <Icon icon="ep:plus" class="mr-4px" />添加节点
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-for="type in ADDABLE_NODE_TYPES" :key="type" :command="type">
                  {{ nodeTypeLabelOf(type) }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </Panel>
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
      </VueFlow>
    </div>

    <!-- 节点配置；顶部留白给外层的「调试」按钮 -->
    <div
      class="w-360px shrink-0 overflow-y-auto border-l border-l-solid border-[var(--el-border-color)] px-16px pb-16px pt-70px"
    >
      <template v-if="selectedNode">
        <div class="mb-12px flex items-center justify-between">
          <span class="text-15px font-600">{{ nodeTypeLabelOf(selectedNode.type) }}</span>
          <el-tag type="info">{{ selectedNode.id }}</el-tag>
        </div>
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
          clearable
        />

        <!-- 开始节点：输入参数 -->
        <template v-if="selectedNode.type === WORKFLOW_NODE_START">
          <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]">
            输入参数，引用方式：<code v-pre>{{ start.参数名 }}</code>
          </div>
          <div
            v-for="(item, index) in selectedNode.data.config.parameters"
            :key="index"
            class="mb-8px flex items-center gap-8px"
          >
            <el-input v-model="item.name" placeholder="参数名" />
            <el-checkbox v-model="item.required">必填</el-checkbox>
            <el-button
              link
              type="danger"
              @click="selectedNode.data.config.parameters.splice(index, 1)"
            >
              <Icon icon="ep:delete" />
            </el-button>
          </div>
          <el-button plain @click="addConfigItem('parameters', { name: '', required: false })">
            添加参数
          </el-button>
        </template>

        <!-- 内容模板节点：模板内容 -->
        <template v-else-if="selectedNode.type === WORKFLOW_NODE_TEMPLATE">
          <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]">
            模板内容，输出字段为 output
          </div>
          <el-input
            v-model="selectedNode.data.config.template"
            type="textarea"
            :rows="8"
            placeholder="例如：你好，{{start.name}}"
          />
          <NodeReferenceTags :references="references" @insert="handleInsertReference" />
        </template>

        <!-- 大模型、知识检索、条件分支 -->
        <LlmNodeForm
          v-else-if="selectedNode.type === WORKFLOW_NODE_LLM"
          :key="`llm-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <KnowledgeNodeForm
          v-else-if="selectedNode.type === WORKFLOW_NODE_KNOWLEDGE"
          :key="`knowledge-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
        />
        <ConditionNodeForm
          v-else-if="selectedNode.type === WORKFLOW_NODE_CONDITION"
          :key="`condition-${selectedNode.id}`"
          v-model:config="selectedNode.data.config"
          :references="references"
          @remove-handle="handleRemoveHandle"
        />

        <!-- 结束节点：工作流输出 -->
        <template v-else-if="selectedNode.type === WORKFLOW_NODE_END">
          <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]">
            工作流输出，值可引用前序节点
          </div>
          <div
            v-for="(item, index) in selectedNode.data.config.outputs"
            :key="index"
            class="mb-8px flex items-center gap-8px"
          >
            <el-input v-model="item.name" class="w-100px!" placeholder="名称" />
            <el-input
              v-model="item.value"
              placeholder="值"
              @focus="focusedOutputIndex = Number(index)"
            />
            <el-button
              link
              type="danger"
              @click="selectedNode.data.config.outputs.splice(index, 1)"
            >
              <Icon icon="ep:delete" />
            </el-button>
          </div>
          <el-button plain @click="addConfigItem('outputs', { name: '', value: '' })">
            添加输出
          </el-button>
          <NodeReferenceTags :references="references" @insert="handleInsertReference" />
        </template>

        <div
          v-if="selectedNode.type !== WORKFLOW_NODE_START && references.length === 0"
          class="mt-12px text-12px text-[var(--el-text-color-secondary)]"
        >
          连线后可引用上游节点的输出
        </div>
        <el-button
          v-if="isRemovable(selectedNode.type)"
          class="mt-16px"
          type="danger"
          plain
          @click="handleRemoveNode"
        >
          删除节点
        </el-button>
      </template>
      <el-empty
        v-else
        description="点击节点编辑配置；拖拽节点圆点连线，选中节点或连线后按 Backspace 删除"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  MarkerType,
  Panel,
  VueFlow,
  useVueFlow,
  type Connection,
  type GraphNode
} from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import { ModelApi } from '@/api/ai1/model'
import { KnowledgeApi } from '@/api/ai1/knowledge'
import { AiModelTypeEnum } from '@/views/ai1/utils/constants'
import {
  WORKFLOW_NODE_END,
  WORKFLOW_NODE_LABELS,
  WORKFLOW_NODE_START,
  WORKFLOW_NODE_TEMPLATE,
  WORKFLOW_TEMPLATE_OUTPUT_KEY,
  createDefaultWorkflowGraph,
  isVueFlowGraph,
  nextEdgeId,
  normalizeEdgeIds,
  type WorkflowGraph,
  type WorkflowGraphError,
  type WorkflowStartParameter
} from '../graph/graph'
import {
  WORKFLOW_EXTRA_NODE_LABELS,
  WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS,
  WORKFLOW_NODE_CONDITION,
  WORKFLOW_NODE_KNOWLEDGE,
  WORKFLOW_NODE_LLM,
  createWorkflowNodeConfig,
  getWorkflowNodeLabel,
  nextWorkflowNodeId,
  summarizeWorkflowExtraNode,
  summarizeWorkflowNode
} from '../node/constants'
import WorkflowNodeCard from '../node/WorkflowNodeCard.vue'
import LlmNodeForm from '../node/LlmNodeForm.vue'
import KnowledgeNodeForm from '../node/KnowledgeNodeForm.vue'
import ConditionNodeForm from '../node/ConditionNodeForm.vue'
import NodeReferenceTags from '../node/NodeReferenceTags.vue'

/** AI 工作流：Vue Flow 图编辑器 */
defineOptions({ name: 'AiWorkflowGraphEditor' })

const props = defineProps<{
  graph?: any // 存量图；不是 Vue Flow 图时使用默认图
}>()

const FLOW_ID = 'ai-workflow-graph-editor'
const NODE_TYPES = [
  WORKFLOW_NODE_START,
  WORKFLOW_NODE_TEMPLATE,
  WORKFLOW_NODE_LLM,
  WORKFLOW_NODE_KNOWLEDGE,
  WORKFLOW_NODE_CONDITION,
  WORKFLOW_NODE_END
]
/** 可添加、删除的节点；开始、结束节点固定各一个 */
const ADDABLE_NODE_TYPES = [
  WORKFLOW_NODE_LLM,
  WORKFLOW_NODE_KNOWLEDGE,
  WORKFLOW_NODE_CONDITION,
  WORKFLOW_NODE_TEMPLATE
]

const message = useMessage()
const {
  fitView,
  findNode,
  nodes,
  edges,
  addNodes,
  addEdges,
  removeNodes,
  removeEdges,
  onEdgesChange
} = useVueFlow(FLOW_ID)

const nodeTypeLabelOf = (type: string) =>
  WORKFLOW_NODE_LABELS[type] || WORKFLOW_EXTRA_NODE_LABELS[type] || type
const isRemovable = (type: string) => ADDABLE_NODE_TYPES.includes(type)

/** 初始图：深拷贝存量图，避免直接修改外部数据；边编号统一为不含特殊字符的 edge_N */
const buildInitialGraph = () => {
  const graph: WorkflowGraph = isVueFlowGraph(props.graph)
    ? JSON.parse(JSON.stringify(props.graph))
    : createDefaultWorkflowGraph()
  return {
    nodes: graph.nodes.map((node) => ({
      id: node.id,
      type: node.type,
      position: node.position || { x: 0, y: 0 },
      data: { ...node.data, config: node.data?.config || {} },
      deletable: isRemovable(node.type)
    })),
    edges: normalizeEdgeIds(graph.edges || []).map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle || undefined
    }))
  }
}
const initialGraph = buildInitialGraph()

const selectedId = ref<string>()
const selectedNode = computed(() => (selectedId.value ? findNode(selectedId.value) : undefined))
const focusedOutputIndex = ref(0)

/** 模型、知识库名称，用于节点卡片摘要 */
const modelNames = ref(new Map<number, string>())
const knowledgeNames = ref(new Map<number, string>())
onMounted(async () => {
  const [models, knowledges] = await Promise.all([
    ModelApi.getModelSimpleList(AiModelTypeEnum.CHAT).catch(() => []),
    KnowledgeApi.getKnowledgeSimpleList().catch(() => [])
  ])
  modelNames.value = new Map<number, string>((models as any[]).map((item) => [item.id, item.name]))
  knowledgeNames.value = new Map<number, string>(
    (knowledges as any[]).map((item) => [item.id, item.name])
  )
})

const summaryOf = (type: string, config: Record<string, any>) =>
  [WORKFLOW_NODE_LLM, WORKFLOW_NODE_KNOWLEDGE].includes(type)
    ? summarizeWorkflowExtraNode(type, config, {
        models: modelNames.value,
        knowledges: knowledgeNames.value
      })
    : summarizeWorkflowNode(type, config)

/** 选中节点的上游节点（沿连线逆向可达），只有它们的输出可能被引用 */
const upstreamNodes = computed(() => {
  const id = selectedId.value
  if (!id) {
    return []
  }
  const visited = new Set<string>()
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
  visited.delete(id)
  return nodes.value.filter((node) => visited.has(node.id))
})

/** 可引用变量；条件、并行分支内的节点能否在汇合后引用，由后端校验 */
const references = computed(() => {
  const result: string[] = []
  upstreamNodes.value.forEach((node: GraphNode) => {
    if (node.type === WORKFLOW_NODE_START) {
      ;(node.data.config.parameters || []).forEach((item: WorkflowStartParameter) => {
        if (item.name?.trim()) {
          result.push(`{{${node.id}.${item.name.trim()}}}`)
        }
      })
    } else if (node.type === WORKFLOW_NODE_TEMPLATE) {
      result.push(`{{${node.id}.${WORKFLOW_TEMPLATE_OUTPUT_KEY}}}`)
    } else {
      ;(WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS[node.type] || []).forEach((field) =>
        result.push(`{{${node.id}.${field}}}`)
      )
    }
  })
  return result
})

/**
 * 连线规则（只做明确非法的提前拦截）：不允许自连、重复连线；条件节点的每个出口只能连一条边。
 * 普通节点可多条出边（并行分叉），节点可多条入边（汇合）；分叉、汇合是否合法由后端完整校验并标红
 */
const outgoingConflict = (source: string, target: string, sourceHandle?: string | null) => {
  const sameHandle = (edge: { sourceHandle?: string | null }) =>
    (edge.sourceHandle || null) === (sourceHandle || null)
  if (findNode(source)?.type === WORKFLOW_NODE_CONDITION) {
    return edges.value.some((edge) => edge.source === source && sameHandle(edge))
      ? '条件分支的每个出口只能连一条线'
      : undefined
  }
  return edges.value.some(
    (edge) => edge.source === source && edge.target === target && sameHandle(edge)
  )
    ? '这两个节点之间已有连线'
    : undefined
}

/** 拖拽时只拦截自连；出边冲突在 handleConnect 中提示原因 */
const isValidConnection = (connection: Connection) => connection.source !== connection.target

/** 连线：编号使用 edge_N；条件节点记录 sourceHandle */
const handleConnect = ({ source, target, sourceHandle }: Connection) => {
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

/** 添加节点：放在现有节点下方，由用户连线 */
const handleAddNode = (type: string) => {
  const id = nextWorkflowNodeId(
    type,
    nodes.value.map((node) => node.id)
  )
  const maxY = Math.max(0, ...nodes.value.map((node) => node.position.y))
  addNodes({
    id,
    type,
    position: { x: 400, y: maxY + 160 },
    data: { config: createWorkflowNodeConfig(type) },
    deletable: true
  })
  selectedId.value = id
}

/** 删除选中的节点，相连的边一并删除 */
const handleRemoveNode = () => {
  if (selectedId.value) {
    removeNodes([selectedId.value])
    selectedId.value = undefined
  }
}

/** 条件节点删除分支后，删除该出口的连线 */
const handleRemoveHandle = (handleId: string) => {
  const nodeId = selectedId.value
  removeEdges(
    edges.value
      .filter((edge) => edge.source === nodeId && edge.sourceHandle === handleId)
      .map((edge) => edge.id)
  )
}

/** 添加开始节点参数或结束节点输出 */
const addConfigItem = (key: 'parameters' | 'outputs', item: Record<string, any>) => {
  const config = selectedNode.value?.data.config
  if (!config) {
    return
  }
  if (!Array.isArray(config[key])) {
    config[key] = []
  }
  config[key].push(item)
}

/** 点击变量：模板节点追加到模板末尾；结束节点追加到最近编辑的输出值 */
const handleInsertReference = (reference: string) => {
  const node = selectedNode.value
  if (node?.type === WORKFLOW_NODE_TEMPLATE) {
    node.data.config.template = (node.data.config.template || '') + reference
  } else if (node?.type === WORKFLOW_NODE_END) {
    const outputs = node.data.config.outputs || []
    const output = outputs[focusedOutputIndex.value] || outputs[0]
    if (output) {
      output.value = (output.value || '') + reference
    }
  }
}

/** 导出图：只保留后端需要的 id、type、position、data 与边的 id、source、target、sourceHandle */
const getData = (): WorkflowGraph => {
  return JSON.parse(
    JSON.stringify({
      nodes: nodes.value.map((node) => ({
        id: node.id,
        type: node.type,
        position: { x: Math.round(node.position.x), y: Math.round(node.position.y) },
        data: node.data.name?.trim()
          ? { name: node.data.name.trim(), config: node.data.config }
          : { config: node.data.config }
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

/** 最近一次校验的错误，用于标记节点、连线 */
const graphErrors = ref<WorkflowGraphError[]>([])
const errorsOf = (nodeId: string) => graphErrors.value.filter((item) => item.nodeId === nodeId)

/** 标记校验错误：出错节点、连线标红，并选中第一个出错节点；传空数组清除标记 */
const markErrors = (errors: WorkflowGraphError[]) => {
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
const selectNode = (nodeId: string) => {
  if (findNode(nodeId)) {
    selectedId.value = nodeId
  }
}

/** 最近一次运行中各节点的状态，用于画布着色；连线变化后不清除，以便对照 */
const runStatusMap = ref<Record<string, number>>({})
const setRunStatus = (statusMap: Record<string, number>) => {
  runStatusMap.value = { ...statusMap }
}

/** 连线被删除后，清除其错误样式引用 */
onEdgesChange(() => {
  if (graphErrors.value.some((item) => item.edgeId)) {
    graphErrors.value = graphErrors.value.filter(
      (item) => !item.edgeId || edges.value.some((edge) => edge.id === item.edgeId)
    )
  }
})

defineExpose({ getData, markErrors, selectNode, setRunStatus })
</script>
