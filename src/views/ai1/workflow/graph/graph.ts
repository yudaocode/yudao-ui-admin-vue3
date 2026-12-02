/**
 * AI 工作流：Vue Flow 图的数据结构与工具
 *
 * 与后端运行图校验（AiWorkflowRunGraphValidator）对齐：节点 type 为 start / template / llm / knowledge / condition / end，配置放在 data.config；
 * 引用格式为 {{节点编号.字段}}，开始节点的字段为参数名，模板节点的字段为 output。
 * 大模型、知识检索、条件分支节点的定义见 ./nodes/constants.ts
 */
import { validateWorkflowExtraNode } from '../node/constants'

export const WORKFLOW_NODE_START = 'start'
export const WORKFLOW_NODE_TEMPLATE = 'template'
export const WORKFLOW_NODE_END = 'end'

/** 模板节点的输出字段，对应后端 TEMPLATE_OUTPUT_KEY */
export const WORKFLOW_TEMPLATE_OUTPUT_KEY = 'output'

export const WORKFLOW_NODE_LABELS: Record<string, string> = {
  [WORKFLOW_NODE_START]: '开始',
  [WORKFLOW_NODE_TEMPLATE]: '内容模板',
  [WORKFLOW_NODE_END]: '结束'
}

export interface WorkflowStartParameter {
  name: string
  required?: boolean
}

export interface WorkflowEndOutput {
  name: string
  value: string
}

export interface WorkflowGraphNode {
  id: string
  type: string
  position: { x: number; y: number }
  data: { name?: string; config: Record<string, any> }
}

export interface WorkflowGraphEdge {
  id: string
  source: string
  target: string
  sourceHandle?: string | null // 条件节点的出口：case:分支编号 或 default；普通节点为空
}

/** 后端 /ai1/workflow/validate 返回的错误项；nodeId、edgeId 为空表示整图问题 */
export interface WorkflowGraphError {
  nodeId?: string | null
  edgeId?: string | null
  field?: string | null
  message: string
}

export interface WorkflowGraph {
  nodes: WorkflowGraphNode[]
  edges: WorkflowGraphEdge[]
}

/** 是否为 Vue Flow 图：存在 data.config 为对象的节点，与后端 AiWorkflowGraphEngine.isGraph 一致 */
export const isVueFlowGraph = (graph: any): boolean => {
  return (
    Array.isArray(graph?.nodes) &&
    graph.nodes.some((node: any) => {
      const config = node?.data?.config
      return config !== null && typeof config === 'object' && !Array.isArray(config)
    })
  )
}

/** 是否为空图：没有任何节点 */
export const isEmptyGraph = (graph: any): boolean => {
  return !Array.isArray(graph?.nodes) || graph.nodes.length === 0
}

/** 解析存量 graph 字符串；为空或格式错误时返回 undefined */
export const parseWorkflowGraph = (graph?: string): any => {
  if (!graph) {
    return undefined
  }
  try {
    return JSON.parse(graph)
  } catch (e) {
    console.error('[parseWorkflowGraph][graph 解析失败]', e)
    return undefined
  }
}

/** 新建工作流的默认图：开始 → 内容模板 → 结束 */
export const createDefaultWorkflowGraph = (): WorkflowGraph => ({
  nodes: [
    {
      id: 'start',
      type: WORKFLOW_NODE_START,
      position: { x: 80, y: 200 },
      data: { config: { parameters: [{ name: 'name', required: true }] } }
    },
    {
      id: 'template_1',
      type: WORKFLOW_NODE_TEMPLATE,
      position: { x: 400, y: 200 },
      data: { config: { template: '你好，{{start.name}}' } }
    },
    {
      id: 'end',
      type: WORKFLOW_NODE_END,
      position: { x: 720, y: 200 },
      data: { config: { outputs: [{ name: 'text', value: '{{template_1.output}}' }] } }
    }
  ],
  edges: [
    { id: 'edge_1', source: 'start', target: 'template_1' },
    { id: 'edge_2', source: 'template_1', target: 'end' }
  ]
})

/**
 * 边编号：edge_N，只含字母、数字、下划线，保存经过 XSS 过滤后保持不变。
 * 不拼接 source、target，避免多出口（条件分支）时编号碰撞
 */
const EDGE_ID_PATTERN = /^edge_(\d+)$/
const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]+$/

/** 生成新的边编号：edge_N，N 取当前最大值 + 1 */
export const nextEdgeId = (ids: string[]): string => {
  let max = 0
  ids.forEach((id) => {
    const match = EDGE_ID_PATTERN.exec(id)
    if (match) {
      max = Math.max(max, Number(match[1]))
    }
  })
  return `edge_${max + 1}`
}

/** 读回的边：缺少编号、编号含特殊字符或重复时重新编号，其余保持不变 */
export const normalizeEdgeIds = <T extends { id?: string }>(edges: T[]): (T & { id: string })[] => {
  const used = new Set<string>()
  const keep = edges.map((edge) => {
    const ok = !!edge.id && SAFE_ID_PATTERN.test(edge.id) && !used.has(edge.id)
    if (ok) {
      used.add(edge.id!)
    }
    return ok
  })
  return edges.map((edge, index) => {
    if (keep[index]) {
      return edge as T & { id: string }
    }
    const id = nextEdgeId([...used])
    used.add(id)
    return { ...edge, id }
  })
}

/** 生成新的模板节点编号：template_N，N 取当前最大值 + 1 */
export const nextTemplateNodeId = (ids: string[]): string => {
  let max = 0
  ids.forEach((id) => {
    const match = /^template_(\d+)$/.exec(id)
    if (match) {
      max = Math.max(max, Number(match[1]))
    }
  })
  return `template_${max + 1}`
}

/** 保存前的基础校验；串行、引用等完整校验由后端负责。返回错误信息，通过时返回 undefined */
export const validateWorkflowGraph = (graph: WorkflowGraph): string | undefined => {
  const countOf = (type: string) => graph.nodes.filter((node) => node.type === type).length
  if (countOf(WORKFLOW_NODE_START) !== 1) {
    return '必须有且只有一个开始节点'
  }
  if (countOf(WORKFLOW_NODE_END) !== 1) {
    return '必须有且只有一个结束节点'
  }
  for (const node of graph.nodes) {
    const config = node.data.config
    if (node.type === WORKFLOW_NODE_START) {
      if ((config.parameters || []).some((item: WorkflowStartParameter) => !item.name?.trim())) {
        return '开始节点的参数名不能为空'
      }
    } else if (node.type === WORKFLOW_NODE_TEMPLATE) {
      if (!config.template?.trim()) {
        return `模板节点(${node.id})的模板内容不能为空`
      }
    } else if (node.type === WORKFLOW_NODE_END) {
      const outputs: WorkflowEndOutput[] = config.outputs || []
      if (outputs.length === 0) {
        return '结束节点至少需要一个输出'
      }
      if (outputs.some((item) => !item.name?.trim())) {
        return '结束节点的输出名称不能为空'
      }
    } else {
      const errorMessage = validateWorkflowExtraNode(node)
      if (errorMessage) {
        return errorMessage
      }
    }
  }
  return undefined
}
