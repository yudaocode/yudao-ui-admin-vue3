import request from '@/config/axios'

/** AI 工作流运行分页 Request VO */
export interface AiWorkflowRunPageReqVO extends PageParam {
  workflowId?: number // 工作流编号
  status?: number // 状态，参见 AiWorkflowRunStatusEnum 枚举
  startTime?: string[] // 开始时间
}

/** AI 工作流调试 Request VO：运行当前画布图（可以是未保存的修改），工作流需已保存 */
export interface AiWorkflowRunDebugReqVO {
  workflowId: number // 工作流编号
  graph: string // 当前画布的图 JSON，可以是未保存的修改
  inputs?: Record<string, any> // 调用参数
}

/** AI 工作流运行 Request VO：运行已保存的工作流定义 */
export interface AiWorkflowRunCreateReqVO {
  workflowId: number // 工作流编号
  inputs?: Record<string, any> // 调用参数
}

/** AI 工作流人工确认 Request VO：第一个有效提交生效并从挂起处继续 */
export interface AiWorkflowRunConfirmReqVO {
  runId: number // 运行编号
  nodeKey: string // 确认节点编号
  iterationIndex?: number // 循环轮次，从 0 开始；循环外为 -1，缺省为 -1
  values?: Record<string, any> // 表单字段的值，key 为字段名
}

/** AI 工作流节点运行摘要；没有记录的节点即未执行 */
export interface AiWorkflowRunNodeSummary {
  nodeKey: string // 节点编号
  iterationIndex?: number // 循环轮次，从 0 开始；循环外为 -1
  status: number // 状态，参见 AiWorkflowNodeRunStatusEnum 枚举
  errorMessage?: string | null // 失败 / 取消原因
  retryCount?: number // 已重试次数
  startTime: number // 开始时间
  endTime?: number | null // 结束时间；运行中为空
  duration?: number | null // 耗时，单位：毫秒；运行中为空
}

/** AI 工作流运行 Response VO */
export interface AiWorkflowRunRespVO {
  id: number // 运行编号
  workflowId: number // 工作流编号
  workflowName?: string | null // 工作流名称；工作流已删除时为空
  status: number // 状态，参见 AiWorkflowRunStatusEnum 枚举
  userId?: number | null // 触发用户编号
  inputs?: Record<string, unknown> | null // 调用参数；分页不返回
  outputs?: Record<string, unknown> | null // 结束节点输出，仅成功时有值；分页不返回
  errorMessage?: string | null // 失败原因
  startTime: number // 开始时间
  endTime?: number | null // 结束时间；运行中为空
  duration?: number | null // 耗时，单位：毫秒；运行中为空
  createTime?: number // 创建时间
  nodes?: AiWorkflowRunNodeSummary[] // 节点摘要，按开始时间升序；仅 /get 返回
}

/** AI 工作流节点运行 Response VO：解析引用后的输入与输出 */
export interface AiWorkflowNodeRunRespVO {
  nodeKey: string // 节点编号
  iterationIndex?: number // 循环轮次，从 0 开始；循环外为 -1
  nodeName?: string | null // 节点名称，取自本次运行的图
  nodeType: string // 节点类型，取自本次运行的图
  status: number // 状态，参见 AiWorkflowNodeRunStatusEnum 枚举
  inputs?: Record<string, unknown> | null // 解析引用后的输入，完整保存
  outputs?: Record<string, unknown> | null // 输出，完整保存
  errorMessage?: string | null // 失败 / 取消原因
  retryCount?: number // 已重试次数
  startTime: number // 开始时间
  endTime?: number | null // 结束时间；运行中为空
  duration?: number | null // 耗时，单位：毫秒；运行中为空
}

/** 调试 AI 工作流：运行当前画布，返回运行编号 */
export const debugWorkflowRun = async (data: AiWorkflowRunDebugReqVO) => {
  return await request.post<number>({ url: '/ai1/workflow/run/debug', data })
}

/** 运行 AI 工作流：运行已保存的图，返回运行编号 */
export const createWorkflowRun = async (data: AiWorkflowRunCreateReqVO) => {
  return await request.post<number>({ url: '/ai1/workflow/run/create', data })
}

/** 停止 AI 工作流运行 */
export const stopWorkflowRun = async (id: number) => {
  return await request.post<boolean>({ url: '/ai1/workflow/run/stop?id=' + id })
}

/** 提交 AI 工作流人工确认 */
export const confirmWorkflowRun = async (data: AiWorkflowRunConfirmReqVO) => {
  return await request.post<boolean>({ url: '/ai1/workflow/run/confirm', data })
}

/** 获得 AI 工作流运行（含节点摘要），运行中按 1 秒轮询 */
export const getWorkflowRun = async (id: number) => {
  return await request.get<AiWorkflowRunRespVO>({ url: '/ai1/workflow/run/get?id=' + id })
}

/** 获得 AI 工作流运行使用的图（JSON 字符串） */
export const getWorkflowRunGraph = async (id: number) => {
  return await request.get<string>({ url: '/ai1/workflow/run/get-graph?id=' + id })
}

/** 获得 AI 工作流节点运行的输入输出快照；循环体内的节点按轮次获取 */
export const getWorkflowRunNode = async (runId: number, nodeKey: string, iterationIndex?: number) => {
  return await request.get<AiWorkflowNodeRunRespVO>({
    url: '/ai1/workflow/run/get-node',
    params: { runId, nodeKey, iterationIndex }
  })
}

/** 获得 AI 工作流运行分页 */
export const getWorkflowRunPage = async (params: AiWorkflowRunPageReqVO) => {
  return await request.get<PageResult<AiWorkflowRunRespVO[]>>({
    url: '/ai1/workflow/run/page',
    params
  })
}
