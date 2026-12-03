<!-- AI 工作流：Vue Flow 图编辑器。节点配置保存在 data.config，条件节点的出边用 sourceHandle 区分分支 -->
<!-- TODO @AI：这个组件，需要进一步拆分下，从而更好维护么？就是搞成一个 components 一样？专门是 workflow 的设计器；然后相关的东西，都挪过来；就有点像 bpm 里的 simple 和 model 设计器；（当然，不用放到根目录的 components）里哈，而是作为 workflow 的 components 一样； -->
<template>
  <div class="flex h-full w-full">
    <!-- 节点面板：点击添加到画布；开始、结束节点固定各一个，由画布展示 -->
    <div
      class="w-160px shrink-0 overflow-y-auto border-r border-r-solid border-[var(--el-border-color)] px-12px py-16px"
      data-testid="workflow-node-palette"
    >
      <div class="mb-12px text-15px font-600">节点</div>
      <div
        v-if="targetLoopId"
        class="mb-8px text-12px leading-18px text-[var(--el-color-primary)]"
        data-testid="workflow-node-palette-loop-hint"
      >
        添加到循环 {{ targetLoopId }} 内
      </div>
      <!-- 原生按钮：支持 Tab 聚焦，Enter、Space 添加 -->
      <button
        v-for="type in ADDABLE_NODE_TYPES"
        :key="type"
        type="button"
        class="mb-8px w-full flex cursor-pointer items-center justify-between rounded-4px border border-solid border-[var(--el-border-color)] bg-[var(--el-bg-color)] px-12px py-8px text-left text-13px hover:border-[var(--el-color-primary)] hover:text-[var(--el-color-primary)] focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-1 focus-visible:outline-[var(--el-color-primary)] disabled:cursor-not-allowed disabled:opacity-50"
        data-testid="workflow-node-palette-item"
        :data-node-type="type"
        :disabled="!isAddable(type)"
        :title="isAddable(type) ? undefined : '需要 ai1:workflow:script 权限'"
        @click="handleAddNode(type)"
      >
        <span>{{ nodeTypeLabelOf(type) }}</span>
        <Icon icon="ep:plus" />
      </button>
    </div>

    <!-- 画布 -->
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

    <!-- 节点配置；顶部留白给外层的「运行记录」「调试」按钮，留白在滚动区之外，滚动的字段不会被按钮压住 -->
    <div
      class="w-360px flex shrink-0 flex-col border-l border-l-solid border-[var(--el-border-color)] pt-70px"
    >
      <div class="min-h-0 flex-1 overflow-y-auto px-16px pb-16px">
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
          <template v-if="selectedNode.type === AiWorkflowNodeTypeEnum.START">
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
          <template v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.TEMPLATE">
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
          <div
            v-if="selectedNode.parentNode"
            class="mt-12px text-12px text-[var(--el-text-color-secondary)]"
          >
            位于循环 {{ selectedNode.parentNode }} 内：只能与同一循环内的节点连线
          </div>

          <!-- 结束节点：工作流输出 -->
          <template v-else-if="selectedNode.type === AiWorkflowNodeTypeEnum.END">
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
            v-if="selectedNode.type !== AiWorkflowNodeTypeEnum.START && references.length === 0"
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
          description="点击节点编辑配置；拖拽节点圆点连线，选中节点或连线后按 Backspace 删除（循环用右侧的删除按钮，连同体内节点）"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { MarkerType, VueFlow, useVueFlow, type Connection, type GraphNode } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import { ModelApi } from '@/api/ai1/model'
import { KnowledgeApi } from '@/api/ai1/knowledge'
import { AgentApi } from '@/api/ai1/agent'
import { checkPermi } from '@/utils/permission'
import {
  AiModelTypeEnum,
  AiWorkflowNodeTypeEnum,
  AiWorkflowNodeTypeLabels
} from '@/views/ai1/utils/constants'
import {
  WORKFLOW_LOOP_BODY_OFFSET,
  WORKFLOW_TEMPLATE_OUTPUT_KEY,
  createDefaultWorkflowGraph,
  getWorkflowLoopStyle,
  isVueFlowGraph,
  nextEdgeId,
  normalizeEdgeIds,
  sortParentNodesFirst,
  type WorkflowGraph,
  type WorkflowGraphError,
  type WorkflowGraphNode,
  type WorkflowStartParameter
} from '../graph/graph'
import {
  WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS,
  WORKFLOW_LOOP_ITEM_FIELDS,
  createWorkflowNodeConfig,
  getWorkflowCodeOutputFields,
  getWorkflowConfirmOutputFields,
  getWorkflowLoopOutputFields,
  getWorkflowNodeLabel,
  nextWorkflowNodeId,
  summarizeWorkflowExtraNode,
  summarizeWorkflowNode
} from '../node/constants'
import WorkflowNodeCard from '../node/WorkflowNodeCard.vue'
import LlmNodeForm from '../node/LlmNodeForm.vue'
import KnowledgeNodeForm from '../node/KnowledgeNodeForm.vue'
import ConditionNodeForm from '../node/ConditionNodeForm.vue'
import HttpNodeForm from '../node/HttpNodeForm.vue'
import CodeNodeForm from '../node/CodeNodeForm.vue'
import AgentNodeForm from '../node/AgentNodeForm.vue'
import SearchNodeForm from '../node/SearchNodeForm.vue'
import LoopNodeForm from '../node/LoopNodeForm.vue'
import ConfirmNodeForm from '../node/ConfirmNodeForm.vue'
import ImageNodeForm from '../node/ImageNodeForm.vue'
import LoopNodeCard from '../node/LoopNodeCard.vue'
import NodeReferenceTags from '../node/NodeReferenceTags.vue'

/** AI 工作流：Vue Flow 图编辑器 */
defineOptions({ name: 'AiWorkflowGraphEditor' })

const props = defineProps<{
  graph?: any // 存量图；不是 Vue Flow 图时使用默认图
}>()

const FLOW_ID = 'ai-workflow-graph-editor' // Vue Flow 实例编号，与运行回放画布隔离
/** 画布支持的节点类型：每种类型注册一个节点卡片插槽；循环用容器卡片单独注册 */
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
  AiWorkflowNodeTypeEnum.END
]
/** 可添加、删除的节点，按此顺序列在节点面板；开始、结束节点固定各一个 */
const ADDABLE_NODE_TYPES = [
  AiWorkflowNodeTypeEnum.LLM,
  AiWorkflowNodeTypeEnum.KNOWLEDGE,
  AiWorkflowNodeTypeEnum.CONDITION,
  AiWorkflowNodeTypeEnum.TEMPLATE,
  AiWorkflowNodeTypeEnum.AGENT,
  AiWorkflowNodeTypeEnum.SEARCH,
  AiWorkflowNodeTypeEnum.IMAGE,
  AiWorkflowNodeTypeEnum.LOOP,
  AiWorkflowNodeTypeEnum.CONFIRM,
  AiWorkflowNodeTypeEnum.HTTP,
  AiWorkflowNodeTypeEnum.CODE
]
/** 需要 ai1:workflow:script 权限才能添加的节点：后端保存、运行时同样校验 */
const SCRIPT_NODE_TYPES = [AiWorkflowNodeTypeEnum.HTTP, AiWorkflowNodeTypeEnum.CODE]
const scriptPermitted = computed(() => checkPermi(['ai1:workflow:script'])) // 随用户权限刷新

const message = useMessage() // 消息弹窗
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

/** 节点类型名称；未知类型显示类型本身 */
const nodeTypeLabelOf = (type: string) => AiWorkflowNodeTypeLabels[type] || type
/** 节点是否可删除：开始、结束节点不可删除 */
const isRemovable = (type: string) => ADDABLE_NODE_TYPES.includes(type)
/** 节点是否可从节点面板添加：HTTP 请求、JS 代码需要脚本节点权限 */
const isAddable = (type: string) => scriptPermitted.value || !SCRIPT_NODE_TYPES.includes(type)

/** 初始图：深拷贝存量图，避免直接修改外部数据；边编号统一为不含特殊字符的 edge_N */
const buildInitialGraph = () => {
  const graph: WorkflowGraph = isVueFlowGraph(props.graph)
    ? JSON.parse(JSON.stringify(props.graph))
    : createDefaultWorkflowGraph()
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
const initialGraph = buildInitialGraph() // 只在创建时读取一次，之后以 Vue Flow 内部状态为准

const selectedId = ref<string>() // 选中的节点编号，右侧面板编辑该节点
/** 选中的节点；已删除时为空 */
const selectedNode = computed(() => (selectedId.value ? findNode(selectedId.value) : undefined))
const focusedOutputIndex = ref(0) // 结束节点最近编辑的输出下标，点击变量时追加到该输出

/** 模型、知识库、Agent 名称，用于节点卡片摘要 */
const modelNames = ref(new Map<number, string>())
const knowledgeNames = ref(new Map<number, string>())
const agentNames = ref(new Map<number, string>())
onMounted(async () => {
  const [models, imageModels, knowledges, agents] = await Promise.all([
    ModelApi.getModelSimpleList(AiModelTypeEnum.CHAT).catch(() => []),
    ModelApi.getModelSimpleList(AiModelTypeEnum.IMAGE).catch(() => []),
    KnowledgeApi.getKnowledgeSimpleList().catch(() => []),
    AgentApi.getAgentSimpleList().catch(() => [])
  ])
  modelNames.value = new Map<number, string>(
    [...(models as any[]), ...(imageModels as any[])].map((item) => [item.id, item.name])
  )
  knowledgeNames.value = new Map<number, string>(
    (knowledges as any[]).map((item) => [item.id, item.name])
  )
  agentNames.value = new Map<number, string>((agents as any[]).map((item) => [item.id, item.name]))
})

/** 节点卡片摘要：大模型、知识检索、Agent、生图节点显示模型、知识库、Agent 名称，其它节点按配置生成 */
const summaryOf = (type: string, config: Record<string, any>) =>
  [
    AiWorkflowNodeTypeEnum.LLM,
    AiWorkflowNodeTypeEnum.KNOWLEDGE,
    AiWorkflowNodeTypeEnum.AGENT,
    AiWorkflowNodeTypeEnum.IMAGE
  ].includes(type)
    ? summarizeWorkflowExtraNode(type, config, {
        models: modelNames.value,
        knowledges: knowledgeNames.value,
        agents: agentNames.value
      })
    : summarizeWorkflowNode(type, config)

/** 沿连线逆向可达的节点编号，不含自身 */
const collectUpstreamIds = (id: string, visited: Set<string>) => {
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

/** 可引用变量；条件、并行分支内的节点能否在汇合后引用，由后端校验 */
const references = computed(() => {
  const result: string[] = []
  const selected = selectedNode.value
  upstreamNodes.value.forEach((node: GraphNode) => {
    if (node.type === AiWorkflowNodeTypeEnum.LOOP) {
      // 循环：体内与自身的输出中为 item、index，循环之后为各输出与 count
      const inside = selected?.parentNode === node.id || selected?.id === node.id
      ;(inside ? WORKFLOW_LOOP_ITEM_FIELDS : getWorkflowLoopOutputFields(node.data.config)).forEach(
        (field) => result.push(`{{${node.id}.${field}}}`)
      )
    } else if (node.type === AiWorkflowNodeTypeEnum.CONFIRM) {
      getWorkflowConfirmOutputFields(node.data.config).forEach((field) =>
        result.push(`{{${node.id}.${field}}}`)
      )
    } else if (node.type === AiWorkflowNodeTypeEnum.START) {
      ;(node.data.config.parameters || []).forEach((item: WorkflowStartParameter) => {
        if (item.name?.trim()) {
          result.push(`{{${node.id}.${item.name.trim()}}}`)
        }
      })
    } else if (node.type === AiWorkflowNodeTypeEnum.TEMPLATE) {
      result.push(`{{${node.id}.${WORKFLOW_TEMPLATE_OUTPUT_KEY}}}`)
    } else if (node.type === AiWorkflowNodeTypeEnum.CODE) {
      // JS 代码：取代码中 return 对象的字段，识别不到时可手动填写
      getWorkflowCodeOutputFields(node.data.config.code).forEach((field) =>
        result.push(`{{${node.id}.${field}}}`)
      )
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
  if (findNode(source)?.type === AiWorkflowNodeTypeEnum.CONDITION) {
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

/** 添加节点：放在现有节点下方，由用户连线；目标为循环时放进循环体，排在已有体内节点右侧 */
const handleAddNode = (type: string) => {
  if (!isAddable(type)) {
    return
  }
  const id = nextWorkflowNodeId(
    type,
    nodes.value.map((node) => node.id)
  )
  const loopId = type === AiWorkflowNodeTypeEnum.LOOP ? undefined : targetLoopId.value
  if (loopId) {
    const children = nodes.value.filter((node) => node.parentNode === loopId)
    const maxX = Math.max(
      WORKFLOW_LOOP_BODY_OFFSET.x - 260,
      ...children.map((node) => node.position.x)
    )
    addNodes({
      id,
      type,
      position: { x: maxX + 260, y: WORKFLOW_LOOP_BODY_OFFSET.y },
      data: { config: createWorkflowNodeConfig(type) },
      parentNode: loopId,
      expandParent: true,
      deletable: true
    })
    selectedId.value = id
    return
  }
  const topNodes = nodes.value.filter((node) => !node.parentNode)
  const maxY = Math.max(
    0,
    ...topNodes.map((node) => node.position.y + (node.dimensions?.height || 0) - 60)
  )
  const isLoop = type === AiWorkflowNodeTypeEnum.LOOP
  addNodes({
    id,
    type,
    position: { x: 400, y: maxY + 160 },
    data: { config: createWorkflowNodeConfig(type) },
    deletable: !isLoop,
    ...(isLoop ? { style: getWorkflowLoopStyle({}) } : {})
  })
  selectedId.value = id
}

/** 删除选中的节点，相连的边一并删除；循环连同体内节点一起删除 */
const handleRemoveNode = () => {
  const node = selectedId.value ? findNode(selectedId.value) : undefined
  if (node) {
    // 循环禁用了 Backspace 删除（不会连带体内节点），removeNodes 同样跳过 deletable=false，这里先放开
    node.deletable = true
    removeNodes([node.id], true, true)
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
  if (node?.type === AiWorkflowNodeTypeEnum.TEMPLATE) {
    node.data.config.template = (node.data.config.template || '') + reference
  } else if (node?.type === AiWorkflowNodeTypeEnum.END) {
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
          : { config: node.data.config },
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

/** 最近一次校验的错误，用于标记节点、连线 */
const graphErrors = ref<WorkflowGraphError[]>([])
/** 节点的校验错误：用于节点卡片标红和右侧面板展示 */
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
/** 设置节点运行状态：nodeKey → 节点运行状态，由运行抽屉每次轮询回传 */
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
