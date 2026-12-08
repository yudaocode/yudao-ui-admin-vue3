import request from '@/config/axios'

/** AI 用量分析 Request VO：汇总、趋势、明细共用同一组筛选条件 */
export interface AiUsageReqVO extends PageParam {
  agentId?: number // Agent 编号
  modelId?: number // 模型编号，按实际使用的模型
  userId?: number // 用户编号
  granularity?: string // 趋势粒度：day 按日（默认）、hour 按小时
  dimension?: string // 明细维度：user 用户（默认）、agent、model、date
  beginTime?: string[] // 时间范围
}

/** AI 用量汇总 Response VO */
export interface AiUsageSummaryRespVO {
  activeAgentCount: number // 活跃 Agent 数：产生模型请求的去重 Agent，不含没有 Agent 的请求
  activeUserCount: number // 活跃用户数：产生模型请求的去重用户
  sessionCount: number // 会话数：产生模型请求的去重会话
  messageCount: number // 消息数（用户与助手合计）
  requestCount: number // 请求数
  successCount: number // 成功数
  failCount: number // 失败数
  cancelCount: number // 取消数
  inputTokens?: number | null // 已知输入 Token 合计
  outputTokens?: number | null // 已知输出 Token 合计
  totalTokens?: number | null // 已知合计 Token
  knownUsageCount: number // 用量已知条数
  unknownUsageCount: number // 用量未知条数
  avgDuration?: number // 成功请求平均耗时，单位：毫秒
  cacheHitRate?: number | null // 缓存命中率，0~100 百分数；无覆盖样本时为空
  cacheCoveredRequestCount?: number // 缓存覆盖样本数：显式返回缓存读 Token 的请求
  cacheEligibleRequestCount?: number // 缓存可统计请求数：覆盖率的分母
  cacheReadInputTokens?: number | null // 覆盖请求的缓存读取 Token 合计
  cacheCoveredInputTokens?: number | null // 覆盖请求的完整输入 Token 合计
}

/** AI 用量趋势 Response VO */
export interface AiUsageTrendRespVO {
  time: string // yyyy-MM-dd 或 yyyy-MM-dd HH:00
  activeUserCount: number // 活跃用户数
  sessionCount: number // 会话数
  messageCount: number // 消息数
  requestCount: number // 请求数
  failCount: number // 失败数
  inputTokens?: number | null // 已知输入 Token 合计
  outputTokens?: number | null // 已知输出 Token 合计
  totalTokens?: number | null // 已知合计 Token
  cacheHitRate?: number | null // 缓存命中率，0~100 百分数；无覆盖样本时为空
  cacheCoveredRequestCount: number // 缓存覆盖的请求数
  cacheEligibleRequestCount: number // 缓存覆盖的基数
  cacheReadInputTokens?: number | null // 覆盖请求的缓存读取 Token 合计
  cacheCoveredInputTokens?: number | null // 覆盖请求的完整输入 Token 合计
}

/** AI 用量明细 Response VO：按用户、Agent、模型或日期分组 */
export interface AiUsageDetailRespVO {
  userId?: number // 用户编号，按用户分组时有值
  userNickname?: string // 用户昵称
  agentId?: number // Agent 编号，按 Agent 分组时有值
  agentName?: string // Agent 名称
  modelId?: number // 模型编号，按模型分组时有值
  modelName?: string // 模型名称
  date?: string // 日期，按日期分组时有值
  sessionCount: number // 会话数
  messageCount: number // 消息数
  requestCount: number // 请求数
  failCount: number // 失败数
  inputTokens?: number | null // 已知输入 Token 合计
  outputTokens?: number | null // 已知输出 Token 合计
  totalTokens?: number | null // 已知合计 Token
  avgDuration?: number // 成功请求的平均耗时，单位：毫秒
  cacheHitRate?: number | null // 缓存命中率，0~100 百分数；无覆盖样本时为空
  cacheCoveredRequestCount: number // 缓存覆盖的请求数
  cacheEligibleRequestCount: number // 缓存覆盖的基数
  cacheReadInputTokens?: number | null // 覆盖请求的缓存读取 Token 合计
  cacheCoveredInputTokens?: number | null // 覆盖请求的完整输入 Token 合计
  lastUsedTime?: Date // 最近使用时间
}

/** AI【我的】使用概览的按日趋势 */
export interface AiUsageMyTrend {
  time: string // 日期，格式 yyyy-MM-dd
  sessionCount: number // 会话数
  messageCount: number // 消息数
}

/** AI【我的】使用概览的 Agent 分布 */
export interface AiUsageMyAgent {
  agentId: number // Agent 编号
  agentName?: string // Agent 名称；当前对用户不可用时为空
  agentAvatar?: string // Agent 头像；当前对用户不可用时为空
  sessionCount: number // 会话数
  messageCount: number // 消息数
}

/** AI【我的】使用概览 Response VO */
export interface AiUsageMyRespVO {
  days: number // 统计天数
  beginTime: Date // 统计开始时间
  endTime: Date // 统计结束时间
  sessionCount: number // 会话数：范围内产生对话请求的去重会话
  messageCount: number // 消息数：用户与助手消息合计
  previousSessionCount: number // 上一周期的会话数
  previousMessageCount: number // 上一周期的消息数
  requestCount: number // 请求数
  inputTokens?: number // 已知输入 Token 合计
  outputTokens?: number // 已知输出 Token 合计
  totalTokens?: number // 已知合计 Token
  unknownUsageCount: number // 用量未知的请求数
  trends: AiUsageMyTrend[] // 按日趋势，没有数据的日期补 0
  agents: AiUsageMyAgent[] // 按 Agent 的消息分布，按消息数倒序
}

/** 获得【我的】使用概览：只统计当前登录用户 */
export const getUsageMy = async (days = 7) => {
  return await request.get<AiUsageMyRespVO>({ url: '/ai1/usage/summary-my', params: { days } })
}

/** 获得用量汇总 */
export const getUsageSummary = async (params: AiUsageReqVO) => {
  return await request.get<AiUsageSummaryRespVO>({ url: '/ai1/usage/summary', params })
}

/** 获得用量趋势 */
export const getUsageTrendList = async (params: AiUsageReqVO) => {
  return await request.get<AiUsageTrendRespVO[]>({ url: '/ai1/usage/trend', params })
}

/** 获得用量明细分页 */
export const getUsagePage = async (params: AiUsageReqVO) => {
  return await request.get<PageResult<AiUsageDetailRespVO[]>>({ url: '/ai1/usage/page', params })
}
