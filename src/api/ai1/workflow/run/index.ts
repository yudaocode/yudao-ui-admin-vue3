import request from '@/config/axios'

// AI 工作流运行
export interface WorkflowRunVO {
  id: number // 运行编号
  workflowId: number // 工作流编号
  workflowName?: string | null // 当前工作流名称；已删除时为空
  version?: number | null // 版本号：正式运行使用的工作流版本；为空表示草稿调试
  status: number // 运行状态，见 AiWorkflowRunStatusEnum
  userId?: number | null // 触发用户编号
  inputs?: Record<string, unknown> | null // 调用参数；分页不返回
  outputs?: Record<string, unknown> | null // 结束节点输出，仅成功时有值；分页不返回
  errorMessage?: string | null // 失败原因
  startTime: number // 开始时间
  endTime?: number | null // 结束时间；运行中为空
  duration?: number | null // 耗时，单位：毫秒；运行中为空
  createTime?: number // 创建时间
  nodes?: WorkflowRunNodeSummaryVO[] // 节点摘要，按开始时间升序；仅 /get 返回
}

// AI 工作流节点运行摘要；没有记录的节点即未执行
export interface WorkflowRunNodeSummaryVO {
  nodeKey: string // 图中的节点编号
  iterationIndex?: number // 循环轮次，从 0 开始；循环外为 -1。循环体内的节点每轮一条
  status: number // 节点状态，见 AiWorkflowNodeRunStatusEnum
  errorMessage?: string | null // 失败 / 取消原因
  retryCount?: number // 已重试次数
  startTime: number // 开始时间
  endTime?: number | null // 结束时间；运行中为空
  duration?: number | null // 耗时，单位：毫秒；运行中为空
}

// AI 工作流节点运行详情：解析引用后的输入与输出
export interface WorkflowRunNodeVO extends WorkflowRunNodeSummaryVO {
  nodeName?: string | null // 快照中节点 data.name
  nodeType: string // 快照中节点 type
  inputs?: Record<string, unknown> | null // 输入，完整保存
  outputs?: Record<string, unknown> | null // 输出，完整保存
}

// 画布调试：运行当前画布（可未保存修改），工作流需已保存
export interface WorkflowRunDebugReqVO {
  workflowId: number // 工作流编号，运行记录关联该工作流
  graph: string // 当前画布的图 JSON
  inputs: Record<string, any> // 开始节点参数
}

// 单节点试跑：按当前画布只执行一个节点，上游输出手填；不落运行记录
export interface WorkflowNodeDebugReqVO {
  workflowId: number // 工作流编号，工作流需已保存
  graph: string // 当前画布的图 JSON
  nodeKey: string // 试跑的节点编号
  state: Record<string, any> // 手填的上游输出：key 为节点编号，value 为该节点的输出
}

// 单节点试跑结果
export interface WorkflowNodeDebugRespVO {
  status: number // 节点状态，见 AiWorkflowNodeRunStatusEnum：成功或失败
  inputs?: Record<string, unknown> | null // 解析引用后的输入
  outputs?: Record<string, unknown> | null // 输出，仅成功时有值
  errorMessage?: string | null // 失败原因
  duration: number // 耗时，单位：毫秒
}

// 人工确认：提交表单值，第一个有效提交生效并从挂起处继续
export interface WorkflowRunConfirmReqVO {
  runId: number // 运行编号
  nodeKey: string // 等待确认的节点编号
  iterationIndex?: number // 循环轮次；循环外为 -1
  values: Record<string, any> // 表单值，key 为字段名
}

// 正式运行：运行工作流的线上版本
export interface WorkflowRunCreateReqVO {
  workflowId: number // 工作流编号
  inputs: Record<string, any> // 开始节点参数
}

// AI 工作流运行 API
export const WorkflowRunApi = {
  // 画布调试，返回运行编号
  debugWorkflowRun: async (data: WorkflowRunDebugReqVO): Promise<number> => {
    return await request.post({ url: `/ai1/workflow/run/debug`, data })
  },

  // 单节点试跑，同步返回这个节点的输入输出
  debugWorkflowNode: async (data: WorkflowNodeDebugReqVO): Promise<WorkflowNodeDebugRespVO> => {
    return await request.post({ url: `/ai1/workflow/run/debug-node`, data })
  },

  // 正式运行工作流的线上版本，返回运行编号
  createWorkflowRun: async (data: WorkflowRunCreateReqVO): Promise<number> => {
    return await request.post({ url: `/ai1/workflow/run/create`, data })
  },

  // 停止运行
  stopWorkflowRun: async (id: number): Promise<boolean> => {
    return await request.post({ url: `/ai1/workflow/run/stop?id=` + id })
  },

  // 提交人工确认
  confirmWorkflowRun: async (data: WorkflowRunConfirmReqVO): Promise<boolean> => {
    return await request.post({ url: `/ai1/workflow/run/confirm`, data })
  },

  // 获得运行（含节点摘要），运行中按 1 秒轮询
  getWorkflowRun: async (id: number): Promise<WorkflowRunVO> => {
    return await request.get({ url: `/ai1/workflow/run/get?id=` + id })
  },

  // 获得本次运行使用的图（JSON 字符串）
  getWorkflowRunGraph: async (id: number): Promise<string> => {
    return await request.get({ url: `/ai1/workflow/run/get-graph?id=` + id })
  },

  // 获得节点运行的输入输出快照；循环体内的节点按轮次获取
  getWorkflowRunNode: async (
    runId: number,
    nodeKey: string,
    iterationIndex?: number
  ): Promise<WorkflowRunNodeVO> => {
    return await request.get({
      url: `/ai1/workflow/run/get-node`,
      params: { runId, nodeKey, iterationIndex }
    })
  },

  // 获得运行记录分页
  getWorkflowRunPage: async (params: any) => {
    return await request.get({ url: `/ai1/workflow/run/page`, params })
  }
}
