import request from '@/config/axios'

/** AI 首页使用概览的统计天数，含今天 */
// TODO @AI：constants 里；枚举下；使用的地方，应该还是 int
export type HomeUsageDays = 7 | 14 | 30

/** AI 首页使用概览的按日趋势 */
export interface HomeUsageTrend {
  time: string // 日期，格式 yyyy-MM-dd
  sessionCount: number // 会话数
  messageCount: number // 消息数
}

/** AI 首页使用概览的 Agent 分布 */
export interface HomeUsageAgent {
  agentId: number // Agent 编号
  agentName?: string // Agent 名称；当前对用户不可用时为空
  agentAvatar?: string // Agent 头像；当前对用户不可用时为空
  sessionCount: number // 会话数
  messageCount: number // 消息数
}

/** AI 首页【我的】使用概览 */
export interface HomeUsage {
  days: HomeUsageDays // 统计天数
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
  trends: HomeUsageTrend[] // 按日趋势，没有数据的日期补 0
  agents: HomeUsageAgent[] // 按 Agent 的消息分布，按消息数倒序
}

// AI 首页 API
export const HomeApi = {
  // 获得【我的】使用概览：只统计当前登录用户
  // TODO @AI：这里还是 number 噢。不要过度设计；
  getUsageMy: async (days: HomeUsageDays = 7): Promise<HomeUsage> => {
    return await request.get({ url: `/ai/home/usage-my`, params: { days } })
  }
}
