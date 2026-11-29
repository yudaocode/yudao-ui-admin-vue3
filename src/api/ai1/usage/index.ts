import request from '@/config/axios'

/** AI 用量筛选条件 */
export interface UsageQuery {
  agentId?: number // Agent 编号
  modelId?: number // 模型编号
  userId?: number // 用户编号
  beginTime?: string[] // 时间范围
}

/** AI 用量汇总 */
export interface UsageSummary {
  activeAgentCount?: number // 活跃 Agent 数：产生对话请求的非空 Agent 去重
  activeUserCount: number // 活跃用户数：产生模型请求的去重用户
  sessionCount: number // 会话数：产生模型请求的去重会话
  messageCount: number // 消息数（用户与助手合计）
  requestCount: number // 请求数
  successCount: number // 成功数
  failCount: number // 失败数
  cancelCount: number // 取消数
  inputTokens?: number | null // 输入 Token
  outputTokens?: number | null // 输出 Token
  totalTokens?: number | null // 合计 Token
  knownUsageCount: number // 用量已知条数
  unknownUsageCount: number // 用量未知条数
  avgDuration?: number // 成功请求平均耗时，单位：毫秒
  cacheHitRate?: number | null // 缓存命中率，0~100 百分数；无覆盖样本时为空
  cacheCoveredRequestCount?: number // 缓存覆盖样本数：显式返回缓存读 Token 的请求
  cacheEligibleRequestCount?: number // 缓存可统计请求数：覆盖率的分母
}

/** AI 用量趋势点 */
export interface UsageTrend {
  time: string // yyyy-MM-dd 或 yyyy-MM-dd HH:00
  activeUserCount: number
  sessionCount: number
  messageCount: number
  requestCount: number
  failCount: number
  inputTokens?: number | null
  outputTokens?: number | null
  totalTokens?: number | null
  cacheHitRate?: number | null // 缓存命中率，0~100 百分数；无覆盖样本时为空
  cacheCoveredRequestCount?: number
  cacheEligibleRequestCount?: number
}

/** AI 用量明细 */
export interface UsageDetail {
  userId?: number
  userNickname?: string
  agentId?: number
  agentName?: string
  modelId?: number
  modelName?: string
  date?: string
  sessionCount: number
  messageCount: number
  requestCount: number
  failCount: number
  inputTokens?: number | null
  outputTokens?: number | null
  totalTokens?: number | null
  avgDuration?: number
  cacheHitRate?: number | null // 缓存命中率，0~100 百分数；无覆盖样本时为空
  cacheCoveredRequestCount?: number
  cacheEligibleRequestCount?: number
  lastUsedTime?: Date
}

/** AI【我的】使用概览的按日趋势 */
export interface UsageMyTrend {
  time: string // 日期，格式 yyyy-MM-dd
  sessionCount: number // 会话数
  messageCount: number // 消息数
}

/** AI【我的】使用概览的 Agent 分布 */
export interface UsageMyAgent {
  agentId: number // Agent 编号
  agentName?: string // Agent 名称；当前对用户不可用时为空
  agentAvatar?: string // Agent 头像；当前对用户不可用时为空
  sessionCount: number // 会话数
  messageCount: number // 消息数
}

/** AI【我的】使用概览 */
export interface UsageMy {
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
  trends: UsageMyTrend[] // 按日趋势，没有数据的日期补 0
  agents: UsageMyAgent[] // 按 Agent 的消息分布，按消息数倒序
}

// AI 用量分析 API
export const UsageApi = {
  // 获得【我的】使用概览：只统计当前登录用户
  getUsageMy: async (days: number): Promise<UsageMy> => {
    return await request.get({ url: `/ai1/usage/summary-my`, params: { days } })
  },

  // 获得用量汇总
  getUsageSummary: async (params: UsageQuery): Promise<UsageSummary> => {
    return await request.get({ url: `/ai1/usage/summary`, params })
  },

  // 获得用量趋势
  getUsageTrendList: async (
    params: UsageQuery & { granularity: string }
  ): Promise<UsageTrend[]> => {
    return await request.get({ url: `/ai1/usage/trend`, params })
  },

  // 获得用量明细分页
  getUsagePage: async (params: UsageQuery & { dimension: string } & PageParam) => {
    return await request.get({ url: `/ai1/usage/page`, params })
  }
}
