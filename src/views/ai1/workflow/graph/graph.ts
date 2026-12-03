/**
 * AI 工作流：Vue Flow 图的数据结构与工具
 *
 * 与后端运行图校验（AiWorkflowRunGraphValidator）对齐：节点 type 为 start / template / llm / knowledge / condition / end，配置放在 data.config；
 * 引用格式为 {{节点编号.字段}}，开始节点的字段为参数名，模板节点的字段为 output。
 * 节点类型见 AiWorkflowNodeTypeEnum；大模型、知识检索、条件分支节点的定义见 ../node/constants.ts
 */
import { AiWorkflowNodeTypeEnum } from '@/views/ai1/utils/constants'
import { validateWorkflowExtraNode } from '../node/constants'

/** 模板节点的输出字段，对应后端 AiWorkflowGraphParser.OUTPUT_TEMPLATE */
export const WORKFLOW_TEMPLATE_OUTPUT_KEY = 'output'

/** 开始节点的参数（data.config.parameters），运行时作为调用参数填写 */
export interface WorkflowStartParameter {
  name: string // 参数名，引用为 {{start.参数名}}
  required?: boolean // 是否必填
}

/** 结束节点的输出（data.config.outputs），组成运行的最终输出 */
export interface WorkflowEndOutput {
  name: string // 输出字段名
  value: string // 输出内容，支持 {{节点编号.字段}} 引用
}

/** 图中的节点 */
export interface WorkflowGraphNode {
  id: string // 节点编号，在图内唯一，也是引用中的节点编号
  type: string // 节点类型，见 AiWorkflowNodeTypeEnum
  position: { x: number; y: number } // 画布坐标，只影响展示
  data: { name?: string; config: Record<string, any> } // name 为自定义名称，空则显示类型名称；config 为节点配置
  parentNode?: string // 所在的循环节点编号：循环体内的节点才有，position 相对循环节点
  width?: number // 循环容器的宽，只影响展示
  height?: number // 循环容器的高，只影响展示
}

/** 循环容器的默认尺寸 */
export const WORKFLOW_LOOP_DEFAULT_SIZE = { width: 560, height: 260 }

/** 循环容器的内边距：头部高度、体内新节点的起始位置 */
export const WORKFLOW_LOOP_BODY_OFFSET = { x: 30, y: 90 }

/** 节点排序：Vue Flow 要求父节点在子节点之前，循环体内的节点排到最后，其余保持原顺序 */
export const sortParentNodesFirst = <T extends { parentNode?: string }>(nodes: T[]): T[] => [
  ...nodes.filter((node) => !node.parentNode),
  ...nodes.filter((node) => !!node.parentNode)
]

/** 循环容器的样式：宽高来自保存的图，缺省为默认尺寸 */
export const getWorkflowLoopStyle = (node: { width?: number; height?: number }) => ({
  width: `${node.width || WORKFLOW_LOOP_DEFAULT_SIZE.width}px`,
  height: `${node.height || WORKFLOW_LOOP_DEFAULT_SIZE.height}px`
})

/** 图中的连线 */
export interface WorkflowGraphEdge {
  id: string // 连线编号：edge_N
  source: string // 起点节点编号
  target: string // 终点节点编号
  sourceHandle?: string | null // 条件节点的出口：case:分支编号 或 default；普通节点为空
}

/** 后端 /ai1/workflow/validate 返回的错误项；nodeId、edgeId 为空表示整图问题 */
export interface WorkflowGraphError {
  nodeId?: string | null // 出错的节点编号
  edgeId?: string | null // 出错的连线编号
  field?: string | null // 出错的字段：节点 data.config 内的配置路径（如 outputs[0].name），或连线的 source / target
  message: string // 错误信息
}

/** 工作流图：保存时序列化为 JSON 字符串，即工作流的 graph 字段 */
export interface WorkflowGraph {
  nodes: WorkflowGraphNode[]
  edges: WorkflowGraphEdge[]
}

/** 是否为 Vue Flow 图：存在 data.config 为对象的节点；不是时编辑器改用默认图 */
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

/** 解析运行使用的图：只取 nodes、edges，为空或格式错误时返回空图，供运行回放只读展示 */
export const parseWorkflowRunGraph = (graph?: string | null): WorkflowGraph => {
  const value = parseWorkflowGraph(graph ?? undefined)
  return {
    nodes: Array.isArray(value?.nodes) ? value.nodes : [],
    edges: Array.isArray(value?.edges) ? value.edges : []
  }
}

/** 新建工作流的默认图：开始 → 内容模板 → 结束 */
export const createDefaultWorkflowGraph = (): WorkflowGraph => ({
  nodes: [
    {
      id: 'start',
      type: AiWorkflowNodeTypeEnum.START,
      position: { x: 80, y: 200 },
      data: { config: { parameters: [{ name: 'name', required: true }] } }
    },
    {
      id: 'template_1',
      type: AiWorkflowNodeTypeEnum.TEMPLATE,
      position: { x: 400, y: 200 },
      data: { config: { template: '你好，{{start.name}}' } }
    },
    {
      id: 'end',
      type: AiWorkflowNodeTypeEnum.END,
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
const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]+$/ // 读回时可保留的边编号：不含 XSS 过滤会改写的字符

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

/** 开始节点的参数名：与后端引用表达式的字段规则（字母、数字、下划线、中划线）一致 */
export const WORKFLOW_START_PARAMETER_NAME_PATTERN = /^[A-Za-z0-9_-]+$/

/** 保存前的基础校验；串行、引用等完整校验由后端负责。返回错误信息，通过时返回 undefined */
export const validateWorkflowGraph = (graph: WorkflowGraph): string | undefined => {
  const countOf = (type: string) => graph.nodes.filter((node) => node.type === type).length
  if (countOf(AiWorkflowNodeTypeEnum.START) !== 1) {
    return '必须有且只有一个开始节点'
  }
  if (countOf(AiWorkflowNodeTypeEnum.END) !== 1) {
    return '必须有且只有一个结束节点'
  }
  for (const node of graph.nodes) {
    const config = node.data.config
    if (node.type === AiWorkflowNodeTypeEnum.START) {
      // 参数名以去掉首尾空格后的为准，与保存、运行时一致
      const names = (config.parameters || []).map((item: WorkflowStartParameter) =>
        item.name?.trim()
      )
      if (names.some((name: string | undefined) => !name)) {
        return '开始节点的参数名不能为空'
      }
      // 与引用 {{start.参数名}} 的字段规则一致，否则无法被引用
      const invalid = names.find(
        (name: string) => !WORKFLOW_START_PARAMETER_NAME_PATTERN.test(name)
      )
      if (invalid) {
        return `开始节点的参数名(${invalid})只能包含字母、数字、下划线、中划线`
      }
      const duplicate = names.find((name: string, index: number) => names.indexOf(name) !== index)
      if (duplicate) {
        return `开始节点的参数名(${duplicate})重复`
      }
    } else if (node.type === AiWorkflowNodeTypeEnum.TEMPLATE) {
      if (!config.template?.trim()) {
        return `模板节点(${node.id})的模板内容不能为空`
      }
    } else if (node.type === AiWorkflowNodeTypeEnum.END) {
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
