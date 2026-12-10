import request from '@/config/axios'

/** AI 请求日志分页 Request VO */
export interface AiRequestLogPageReqVO extends PageParam {
  requestId?: string // 请求编号（本地 UUID）
  userId?: number // 用户编号
  bizType?: number // 业务类型，参见 AiRequestLogBizTypeEnum 枚举，对应 ai1_request_log_biz_type 字典
  agentId?: number // Agent 编号
  sessionId?: number // 会话编号
  platform?: string // 平台，参见 AiPlatformEnum 枚举
  modelId?: number // 模型编号
  model?: string // 模型标识，模糊匹配
  status?: number // 状态，参见 AiRequestLogStatusEnum 枚举，对应 ai1_request_log_status 字典
  beginTime?: string[] // 开始时间
}

/** AI 请求日志 Response VO */
export interface AiRequestLogRespVO {
  id: number // 编号
  requestId: string // 请求编号（服务端生成的 UUID）
  userId?: number // 用户编号
  userNickname?: string | null // 用户昵称，用户不存在时为空
  bizType: number // 业务类型，参见 AiRequestLogBizTypeEnum 枚举，对应 ai1_request_log_biz_type 字典
  bizId?: number | null // 业务编号
  agentId?: number | null // Agent 编号，非 Session 请求为空
  sessionId?: number | null // 会话编号，非 Session 请求为空
  platform: string // 模型平台，参见 AiPlatformEnum 枚举
  modelId?: number | null // 模型编号
  model: string // 模型标识
  status: number // 状态，参见 AiRequestLogStatusEnum 枚举，对应 ai1_request_log_status 字典
  errorMessage?: string | null // 错误信息
  beginTime: number // 开始时间
  endTime: number | null // 结束时间
  duration: number | null // 耗时（毫秒）
  inputTokens?: number | null // 输入 Token，未知为 null
  outputTokens?: number | null // 输出 Token，未知为 null
  totalTokens?: number | null // 合计 Token，未知为 null
  responseMetadata?: Record<string, any> | null // 响应元数据（JSON 对象）
  createTime: number // 创建时间
}

/** AI 请求日志统计 Response VO */
export interface AiRequestLogStatisticsRespVO {
  requestCount: number // 请求总数
  successCount: number // 成功数
  failCount: number // 失败数
  cancelCount: number // 取消数
  inputTokens?: number | null // 已知输入 Token 合计
  outputTokens?: number | null // 已知输出 Token 合计
  totalTokens?: number | null // 完整用量的合计 Token
  knownUsageCount: number // 完整用量条数
  unknownUsageCount: number // 用量未知条数
}

/** 查询请求日志分页 */
export const getRequestLogPage = async (params: AiRequestLogPageReqVO) => {
  return await request.get<PageResult<AiRequestLogRespVO[]>>({
    url: '/ai1/request-log/page',
    params
  })
}

/** 查询请求日志 */
export const getRequestLog = async (id: number) => {
  return await request.get<AiRequestLogRespVO>({ url: '/ai1/request-log/get?id=' + id })
}

/** 查询请求日志统计：统计全部匹配记录，不受分页影响 */
export const getRequestLogStatistics = async (params: AiRequestLogPageReqVO) => {
  return await request.get<AiRequestLogStatisticsRespVO>({
    url: '/ai1/request-log/statistics',
    params
  })
}
