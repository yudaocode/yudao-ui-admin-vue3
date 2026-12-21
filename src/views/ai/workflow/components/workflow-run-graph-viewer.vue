<!-- AI 工作流：运行图回放。只读展示本次运行使用的图，按节点运行状态着色，未执行的节点置灰 -->
<script setup lang="ts">
import type { AiWorkflowResourceNames } from '@/api/ai/workflow'

import { MarkerType, VueFlow, useVueFlow } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'

import {
  getWorkflowLoopStyle,
  getWorkflowNodeLabel,
  normalizeEdgeIds,
  sortParentNodesFirst,
  summarizeWorkflowNode
} from '@/views/ai/workflow/utils'
import { AiWorkflowNodeRunStatusEnum, AiWorkflowNodeTypeEnum } from '@/utils/constants'

import WorkflowNodeCard from './workflow-node-card.vue'
import LoopNodeCard from './loop-node-card.vue'

defineOptions({ name: 'AiWorkflowRunGraphViewer' })

const props = defineProps<{
  graph: { nodes: any[]; edges: any[] } // 本次运行使用的图
  resourceNames?: AiWorkflowResourceNames // 图引用资源的名称，用于节点摘要；查不到的显示类型 + 编号
  statusMap: Record<string, number> // nodeKey → 节点运行状态
  finished?: boolean // 运行已结束：没有状态的节点视为未执行
  selectedKey?: string
}>()

const emit = defineEmits<{
  'node-click': [nodeKey: string]
}>()

const flowId = `ai-workflow-run-graph-${Math.random().toString(36).slice(2, 10)}` // 每个实例使用独立的 flow id，避免与编辑器画布共享状态
const { fitView } = useVueFlow(flowId)

const cardNodeTypes = computed(() =>
  [...new Set(props.graph.nodes.map((node) => node.type))].filter(
    (type) => type !== AiWorkflowNodeTypeEnum.LOOP
  )
) // 用普通节点卡片渲染的类型；循环用容器卡片单独注册

/** 节点：父节点在前；循环带容器宽高，体内节点带所在循环（position 相对循环） */
const flowNodes = computed(() =>
  sortParentNodesFirst(props.graph.nodes).map((node) => ({
    id: node.id,
    type: node.type,
    position: node.position || { x: 0, y: 0 },
    data: {
      label: getWorkflowNodeLabel(node),
      summary: summarizeWorkflowNode(node.type, node.data?.config, props.resourceNames),
      config: node.data?.config || {}
    },
    ...(node.type === AiWorkflowNodeTypeEnum.LOOP ? { style: getWorkflowLoopStyle(node) } : {}),
    ...(node.parentNode ? { parentNode: node.parentNode } : {})
  }))
)

const flowEdges = computed(() =>
  normalizeEdgeIds(props.graph.edges).map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle || undefined,
    animated: props.statusMap[edge.target] === AiWorkflowNodeRunStatusEnum.RUNNING
  }))
)
</script>

<template>
  <div class="h-full w-full">
    <VueFlow
      :id="flowId"
      :nodes="flowNodes"
      :edges="flowEdges"
      :default-edge-options="{ markerEnd: MarkerType.ArrowClosed }"
      :nodes-draggable="false"
      :nodes-connectable="false"
      :edges-updatable="false"
      :min-zoom="0.2"
      :max-zoom="1.6"
      @node-click="({ node }) => emit('node-click', node.id)"
      @nodes-initialized="fitView({ padding: 0.15, maxZoom: 1 })"
    >
      <Background :gap="20" :size="1" />
      <template
        v-for="nodeType in cardNodeTypes"
        :key="nodeType"
        #[`node-${nodeType}`]="{ id, data }"
      >
        <WorkflowNodeCard
          :id="id"
          :type="nodeType"
          :label="data.label"
          :summary="data.summary"
          :config="data.config"
          :selected="id === selectedKey"
          :run-status="statusMap[id]"
          :dimmed="finished && statusMap[id] === undefined"
        />
      </template>
      <!-- 循环：容器节点，体内节点为其子节点 -->
      <template #node-loop="{ id, data }">
        <LoopNodeCard
          :id="id"
          :label="data.label"
          :summary="data.summary"
          :selected="id === selectedKey"
          :run-status="statusMap[id]"
          :dimmed="finished && statusMap[id] === undefined"
          readonly
        />
      </template>
    </VueFlow>
  </div>
</template>
