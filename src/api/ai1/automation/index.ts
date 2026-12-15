import request from '@/config/axios'

/** AI 定时任务分页 Request VO */
export interface AiAutomationPageReqVO extends PageParam {
  name?: string // 任务名称，模糊匹配
  targetType?: number // 目标类型，参见 AiAutomationTargetTypeEnum 枚举
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI 定时任务新增/修改 Request VO */
export interface AiAutomationSaveReqVO {
  id?: number // 编号
  name: string // 任务名称
  description?: string // 任务描述
  cronExpression: string // Cron 表达式
  targetType: number // 目标类型，参见 AiAutomationTargetTypeEnum 枚举
  targetId: number // 目标编号：Agent 编号或工作流编号
  inputPayload?: string // 触发输入：Agent 为发送的消息文本，必填；工作流为开始节点参数，JSON 对象
  notifyChannelId?: number // 结果通知的消息渠道编号；为空时不推送
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI 定时任务 Response VO */
export interface AiAutomationRespVO {
  id: number // 编号
  name: string // 任务名称
  description?: string // 任务描述
  cronExpression: string // Cron 表达式
  targetType: number // 目标类型，参见 AiAutomationTargetTypeEnum 枚举
  targetId: number // 目标编号
  targetName?: string // 目标名称；目标已删除时为空
  inputPayload?: string // 触发输入
  notifyChannelId?: number // 结果通知的消息渠道编号
  notifyChannelName?: string // 结果通知的消息渠道名称；渠道已删除时为空
  status: number // 状态，参见 CommonStatusEnum 枚举
  lastExecuteTime?: Date // 最近一次执行时间
  lastExecuteStatus?: number // 最近一次执行状态，参见 AiAutomationLogStatusEnum 枚举
  nextExecuteTime?: Date // 下次触发时间；已暂停时为空
  createTime: Date // 创建时间
}

/** AI 定时任务执行记录分页 Request VO */
export interface AiAutomationLogPageReqVO extends PageParam {
  automationId: number // 定时任务编号
  status?: number // 执行状态，参见 AiAutomationLogStatusEnum 枚举
  triggerMode?: number // 触发方式，参见 AiAutomationTriggerModeEnum 枚举
}

/** AI 定时任务执行记录 Response VO */
export interface AiAutomationLogRespVO {
  id: number // 编号
  automationId: number // 定时任务编号
  triggerMode: number // 触发方式，参见 AiAutomationTriggerModeEnum 枚举
  status: number // 执行状态，参见 AiAutomationLogStatusEnum 枚举
  refSessionId?: number // 生成的会话编号：目标为 Agent 时
  refWorkflowRunId?: number // 生成的运行编号：目标为工作流时
  outputSummary?: string // 输出摘要
  errorMessage?: string // 失败原因
  startTime: Date // 开始时间
  endTime?: Date // 结束时间
  durationMs?: number // 耗时，单位：毫秒
}

/** 查询定时任务分页 */
export const getAutomationPage = async (params: AiAutomationPageReqVO) => {
  return await request.get<PageResult<AiAutomationRespVO[]>>({
    url: '/ai1/automation/page',
    params
  })
}

/** 查询定时任务 */
export const getAutomation = async (id: number) => {
  return await request.get<AiAutomationRespVO | null>({ url: '/ai1/automation/get?id=' + id })
}

/** 新增定时任务 */
export const createAutomation = async (data: AiAutomationSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/automation/create', data })
}

/** 更新定时任务 */
export const updateAutomation = async (data: AiAutomationSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/automation/update', data })
}

/** 更新定时任务状态 */
export const updateAutomationStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: '/ai1/automation/update-status',
    params: { id, status }
  })
}

/** 删除定时任务 */
export const deleteAutomation = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/automation/delete?id=' + id })
}

/** 立即执行一次定时任务，返回执行记录编号 */
export const executeAutomation = async (id: number) => {
  return await request.post<number>({ url: '/ai1/automation/execute', params: { id } })
}

/** 查询定时任务执行记录分页 */
export const getAutomationLogPage = async (params: AiAutomationLogPageReqVO) => {
  return await request.get<PageResult<AiAutomationLogRespVO[]>>({
    url: '/ai1/automation/log/page',
    params
  })
}

/** 查询定时任务执行记录 */
export const getAutomationLog = async (id: number) => {
  return await request.get<AiAutomationLogRespVO | null>({
    url: '/ai1/automation/log/get?id=' + id
  })
}
