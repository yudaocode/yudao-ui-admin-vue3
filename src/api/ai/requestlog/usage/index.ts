import request from '@/config/axios'

/** AI 用量筛选条件 */
export interface UsageQuery {
  agentId?: number // Agent 编号
  modelId?: number // 模型编号
  userId?: number // 用户编号
  beginTime?: string[] // 时间范围
}

/** 明细维度 */
// TODO @AI：constatns 里；
export type UsageDimension = 'user' | 'agent' | 'model' | 'date'

/** 趋势粒度 */
// TODO @AI：constatns 里；
export type UsageGranularity = 'day' | 'hour'

/** AI 用量汇总 */
export interface UsageSummary {
  activeUserCount: number // 活跃用户数：产生模型请求的去重用户
  sessionCount: number // 会话数：产生模型请求的去重会话
  messageCount: number // 消息数（用户与助手合计）
  requestCount: number // 请求数
  successCount: number // 成功数
  failCount: number // 失败数
  cancelCount: number // 取消数
  inputTokens?: number // 输入 Token
  outputTokens?: number // 输出 Token
  totalTokens?: number // 合计 Token
  knownUsageCount: number // 用量已知条数
  unknownUsageCount: number // 用量未知条数
  avgDuration?: number // 成功请求平均耗时，单位：毫秒
}

/** AI 用量趋势点 */
export interface UsageTrend {
  time: string // yyyy-MM-dd 或 yyyy-MM-dd HH:00
  activeUserCount: number
  sessionCount: number
  messageCount: number
  requestCount: number
  failCount: number
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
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
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  avgDuration?: number
  lastUsedTime?: Date
}

// AI 用量分析 API
export const UsageApi = {
  // 获得用量汇总
  getUsageSummary: async (params: UsageQuery): Promise<UsageSummary> => {
    return await request.get({ url: `/ai/usage/summary`, params })
  },

  // 获得用量趋势
  getUsageTrendList: async (
    params: UsageQuery & { granularity: UsageGranularity }
  ): Promise<UsageTrend[]> => {
    return await request.get({ url: `/ai/usage/trend`, params })
  },

  // 获得用量明细分页
  getUsagePage: async (params: UsageQuery & { dimension: UsageDimension } & PageParam) => {
    return await request.get({ url: `/ai/usage/page`, params })
  },

  // 导出用量明细 Excel
  exportUsage: async (params: UsageQuery & { dimension: UsageDimension }) => {
    return await request.download({ url: `/ai/usage/export-excel`, params })
  }
}
