/**
 * AI 工作流：大模型、知识检索、条件分支节点的定义
 *
 * 配置结构与后端节点配置校验（AiWorkflowRunGraphValidator）对齐，放在 data.config；
 * 条件节点的出边通过 edge.sourceHandle 区分：case:<分支编号> 或 default。
 * 节点类型及名称见 utils/constants 的 AiWorkflowNodeTypeEnum、AiWorkflowNodeTypeLabels；
 * 检索模式复用字典 ai1_knowledge_retrieval_mode
 */
import { AiWorkflowNodeTypeEnum, AiWorkflowNodeTypeLabels } from '@/views/ai1/utils/constants'

/** 条件节点默认出口的 sourceHandle */
export const WORKFLOW_CONDITION_DEFAULT_HANDLE = 'default'

/** 条件分支出口的 sourceHandle */
export const toConditionCaseHandle = (caseId: string) => `case:${caseId}`

/** 各节点可被引用的输出字段，即 {{节点编号.字段}} 中的字段 */
export const WORKFLOW_EXTRA_NODE_OUTPUT_FIELDS: Record<string, string[]> = {
  [AiWorkflowNodeTypeEnum.LLM]: ['text', 'usage.totalTokens'],
  [AiWorkflowNodeTypeEnum.KNOWLEDGE]: ['text', 'chunks', 'degraded'],
  [AiWorkflowNodeTypeEnum.CONDITION]: ['branch']
}

export interface WorkflowLlmConfig {
  modelId?: number // 对话模型编号
  systemPrompt?: string
  userPrompt: string
  temperature?: number // 0 ~ 2，空则用模型配置
  maxTokens?: number // 正整数，空则用模型配置
  timeoutSeconds?: number // 1 ~ 300，默认 120
  maxRetries?: number // 0 ~ 2，默认 0
}

export interface WorkflowKnowledgeConfig {
  knowledgeId?: number
  query: string
  topK?: number // 1 ~ 20，空则用知识库配置
  similarityThreshold?: number // 0 ~ 1，空则用知识库配置
  retrievalMode?: 'VECTOR' | 'KEYWORD' | 'HYBRID' // 空则用知识库配置
  timeoutSeconds?: number // 1 ~ 60，默认 30
  maxRetries?: number // 0 ~ 2，默认 0
}

export interface WorkflowCondition {
  left: string
  operator: string
  right?: string
}

export interface WorkflowConditionCase {
  id: string // 节点内唯一，出边 sourceHandle 为 case:<id>
  logic?: 'AND' | 'OR'
  conditions: WorkflowCondition[]
}

export interface WorkflowConditionConfig {
  cases: WorkflowConditionCase[]
}

/**
 * 条件运算符，与后端 AiWorkflowConditionOperatorEnum 一致
 *
 * unary 为 true 时不需要右值，numeric 为 true 时两边必须是数字；带表单校验元数据，不做成字典
 */
export const WORKFLOW_CONDITION_OPERATORS = [
  { value: 'EQ', label: '等于' },
  { value: 'NE', label: '不等于' },
  { value: 'GT', label: '大于', numeric: true },
  { value: 'GTE', label: '大于等于', numeric: true },
  { value: 'LT', label: '小于', numeric: true },
  { value: 'LTE', label: '小于等于', numeric: true },
  { value: 'CONTAINS', label: '包含' },
  { value: 'NOT_CONTAINS', label: '不包含' },
  { value: 'STARTS_WITH', label: '开头是' },
  { value: 'ENDS_WITH', label: '结尾是' },
  { value: 'EMPTY', label: '为空', unary: true },
  { value: 'NOT_EMPTY', label: '不为空', unary: true }
]

/** 是否为一元运算符（为空、不为空）：不需要右值，表单隐藏右值输入框 */
export const isUnaryConditionOperator = (operator?: string) =>
  WORKFLOW_CONDITION_OPERATORS.some((item) => item.value === operator && item.unary)

/** 是否为数值比较运算符（大于、小于等）：保存前要求填写右值 */
const isNumericConditionOperator = (operator?: string) =>
  WORKFLOW_CONDITION_OPERATORS.some((item) => item.value === operator && item.numeric)

/** 生成条件：默认等于 */
export const createWorkflowCondition = (): WorkflowCondition => ({
  left: '',
  operator: 'EQ',
  right: ''
})

/** 生成分支编号：case_N，N 取当前最大值 + 1 */
export const nextConditionCaseId = (cases: WorkflowConditionCase[]): string => {
  let max = 0
  cases.forEach((item) => {
    const match = /^case_(\d+)$/.exec(item.id)
    if (match) {
      max = Math.max(max, Number(match[1]))
    }
  })
  return `case_${max + 1}`
}

/** 新节点的默认配置 */
export const createWorkflowNodeConfig = (type: string): Record<string, any> => {
  if (type === AiWorkflowNodeTypeEnum.LLM) {
    return { modelId: undefined, systemPrompt: '', userPrompt: '' }
  }
  if (type === AiWorkflowNodeTypeEnum.KNOWLEDGE) {
    return { knowledgeId: undefined, query: '' }
  }
  if (type === AiWorkflowNodeTypeEnum.CONDITION) {
    return { cases: [{ id: 'case_1', logic: 'AND', conditions: [createWorkflowCondition()] }] }
  }
  return {}
}

/** 生成节点编号：{type}_N，N 取当前最大值 + 1 */
export const nextWorkflowNodeId = (type: string, ids: string[]): string => {
  const pattern = new RegExp(`^${type}_(\\d+)$`)
  let max = 0
  ids.forEach((id) => {
    const match = pattern.exec(id)
    if (match) {
      max = Math.max(max, Number(match[1]))
    }
  })
  return `${type}_${max + 1}`
}

/** 条件节点的出边端口：各分支 + 默认 */
export const getConditionHandles = (config?: Record<string, any>) => {
  const cases: WorkflowConditionCase[] = config?.cases || []
  return [
    ...cases.map((item, index) => ({
      id: toConditionCaseHandle(item.id),
      label: `分支 ${index + 1}`
    })),
    { id: WORKFLOW_CONDITION_DEFAULT_HANDLE, label: '默认' }
  ]
}

/** 节点卡片上的配置摘要 */
export const summarizeWorkflowExtraNode = (
  type: string,
  config: Record<string, any>,
  names?: { models?: Map<number, string>; knowledges?: Map<number, string> }
): string => {
  if (type === AiWorkflowNodeTypeEnum.LLM) {
    if (!config.modelId) {
      return '未选择模型'
    }
    const model = names?.models?.get(config.modelId) || `模型 #${config.modelId}`
    return `${model}：${config.userPrompt || '未填写提示词'}`
  }
  if (type === AiWorkflowNodeTypeEnum.KNOWLEDGE) {
    if (!config.knowledgeId) {
      return '未选择知识库'
    }
    const name = names?.knowledges?.get(config.knowledgeId) || `知识库 #${config.knowledgeId}`
    return `${name}：${config.query || '未填写查询'}`
  }
  if (type === AiWorkflowNodeTypeEnum.CONDITION) {
    return `${(config.cases || []).length} 个分支 + 默认`
  }
  return ''
}

/** 节点名称：优先 data.name，否则用类型名称 */
export const getWorkflowNodeLabel = (node: { type: string; data?: { name?: string } }) =>
  node.data?.name?.trim() || AiWorkflowNodeTypeLabels[node.type] || node.type

/** 全部节点类型的配置摘要，用于运行回放等只读画布 */
export const summarizeWorkflowNode = (type: string, config: Record<string, any> = {}): string => {
  if (type === AiWorkflowNodeTypeEnum.START) {
    const names = (config.parameters || []).map((item: { name: string }) => item.name)
    return names.length > 0 ? `参数：${names.join('、')}` : '无参数'
  }
  if (type === AiWorkflowNodeTypeEnum.TEMPLATE) {
    return config.template || '未填写模板'
  }
  if (type === AiWorkflowNodeTypeEnum.END) {
    const names = (config.outputs || []).map((item: { name: string }) => item.name)
    return names.length > 0 ? `输出：${names.join('、')}` : '未配置输出'
  }
  return summarizeWorkflowExtraNode(type, config)
}

/** 保存前的基础校验；引用、连线等完整校验由后端 validate 负责。通过时返回 undefined */
export const validateWorkflowExtraNode = (node: {
  id: string
  type: string
  data: { config: Record<string, any> }
}): string | undefined => {
  const config = node.data.config || {}
  if (node.type === AiWorkflowNodeTypeEnum.LLM) {
    if (!config.modelId) {
      return `大模型节点(${node.id})未选择模型`
    }
    if (!config.userPrompt?.trim()) {
      return `大模型节点(${node.id})的用户提示词不能为空`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.KNOWLEDGE) {
    if (!config.knowledgeId) {
      return `知识检索节点(${node.id})未选择知识库`
    }
    if (!config.query?.trim()) {
      return `知识检索节点(${node.id})的查询内容不能为空`
    }
  } else if (node.type === AiWorkflowNodeTypeEnum.CONDITION) {
    const cases: WorkflowConditionCase[] = config.cases || []
    if (cases.length === 0) {
      return `条件节点(${node.id})至少需要一个分支`
    }
    for (const [index, item] of cases.entries()) {
      if (!item.conditions?.length) {
        return `条件节点(${node.id})的分支 ${index + 1} 至少需要一个条件`
      }
      for (const condition of item.conditions) {
        if (!condition.left?.trim()) {
          return `条件节点(${node.id})的分支 ${index + 1} 存在未填写的左值`
        }
        // 等于、包含等允许与空串比较；数值比较必须有右值
        if (isNumericConditionOperator(condition.operator) && !condition.right?.trim()) {
          return `条件节点(${node.id})的分支 ${index + 1} 数值比较缺少右值`
        }
      }
    }
  }
  return undefined
}
