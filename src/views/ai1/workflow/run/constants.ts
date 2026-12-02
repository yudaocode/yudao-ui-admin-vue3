/**
 * AI 工作流运行：状态与展示工具
 *
 * 状态取值与后端 AiWorkflowRunStatusEnum、AiWorkflowNodeRunStatusEnum 及字典 ai1_workflow_run_status、ai1_workflow_node_run_status 一致
 */

// TODO @AI：拿到 constants 里；
/** 运行状态 */
export const WorkflowRunStatusEnum = {
  RUNNING: 10, // 运行中
  SUCCESS: 20, // 成功
  FAILED: 30, // 失败
  CANCELED: 40 // 已取消
}

// TODO @AI：拿到 constants 里；
/** 节点运行状态；没有运行记录的节点为未执行 */
export const WorkflowRunNodeStatusEnum = {
  RUNNING: 10, // 运行中
  SUCCESS: 20, // 成功
  FAILED: 30, // 失败
  CANCELED: 50 // 已取消
}

// TODO @AI：一些事字典啊。加一下；
type TagType = 'primary' | 'success' | 'danger' | 'info' | 'warning'

interface StatusOption {
  value: number
  label: string
  type: TagType
}

export const WORKFLOW_RUN_STATUS_OPTIONS: StatusOption[] = [
  { value: WorkflowRunStatusEnum.RUNNING, label: '运行中', type: 'primary' },
  { value: WorkflowRunStatusEnum.SUCCESS, label: '成功', type: 'success' },
  { value: WorkflowRunStatusEnum.FAILED, label: '失败', type: 'danger' },
  { value: WorkflowRunStatusEnum.CANCELED, label: '已取消', type: 'warning' }
]

export const WORKFLOW_RUN_NODE_STATUS_OPTIONS: StatusOption[] = [
  { value: WorkflowRunNodeStatusEnum.RUNNING, label: '运行中', type: 'primary' },
  { value: WorkflowRunNodeStatusEnum.SUCCESS, label: '成功', type: 'success' },
  { value: WorkflowRunNodeStatusEnum.FAILED, label: '失败', type: 'danger' },
  { value: WorkflowRunNodeStatusEnum.CANCELED, label: '已取消', type: 'warning' }
]

export const getWorkflowRunStatusOption = (status?: number) =>
  WORKFLOW_RUN_STATUS_OPTIONS.find((item) => item.value === status)

export const getWorkflowRunNodeStatusOption = (status?: number) =>
  WORKFLOW_RUN_NODE_STATUS_OPTIONS.find((item) => item.value === status)

/** 是否为运行中（需要继续轮询） */
export const isWorkflowRunning = (status?: number) => status === WorkflowRunStatusEnum.RUNNING

/** 节点类型名称；与画布节点类型保持一致 */
// TODO @AI：字典把；
export const WORKFLOW_RUN_NODE_TYPE_LABELS: Record<string, string> = {
  start: '开始',
  template: '内容模板',
  llm: '大模型',
  knowledge: '知识检索',
  condition: '条件分支',
  end: '结束'
}

/** 耗时展示：毫秒 → 1.23 s / 120 ms */
// TODO @AI：format ts？
export const formatWorkflowRunDuration = (duration?: number | null) => {
  if (duration === null || duration === undefined) {
    return '-'
  }
  return duration >= 1000 ? `${(duration / 1000).toFixed(2)} s` : `${duration} ms`
}

/** JSON 展示：空值显示 -，字符串原样展示 */
// TODO @AI：format ts？
export const formatWorkflowRunJson = (value: unknown) => {
  if (value === null || value === undefined) {
    return '-'
  }
  if (typeof value === 'string') {
    return value
  }
  return JSON.stringify(value, null, 2)
}

/** 解析本次运行使用的图；格式错误时返回空图 */
// TODO @AI：拿到 workflow 拿到 grph里面作为  utils？类似哪个 parser？
export const parseWorkflowRunGraph = (graph?: string | null): { nodes: any[]; edges: any[] } => {
  try {
    const value = graph ? JSON.parse(graph) : undefined
    return {
      nodes: Array.isArray(value?.nodes) ? value.nodes : [],
      edges: Array.isArray(value?.edges) ? value.edges : []
    }
  } catch {
    return { nodes: [], edges: [] }
  }
}

/** 运行抽屉的打开参数 */
// TODO @AI：这个必须放在这里么？
export interface WorkflowRunDrawerOptions {
  mode: 'debug' | 'run' // debug 运行当前画布（可未保存修改）；run 运行已保存的定义
  graph: any // debug 为当前画布图；run 为已保存的图，仅用于读取开始节点参数
  getGraph?: () => any // debug 时每次点击运行前读取最新画布
  beforeRun?: (graph: any) => Promise<boolean> // debug 运行前的完整校验；返回 false 时不运行
  workflowId?: number // 必填；新建未保存的工作流需先保存
  workflowName?: string
}

/** 轮询间隔（毫秒） */
// TODO @AI：constants 里？
export const WORKFLOW_RUN_POLL_INTERVAL = 1000
