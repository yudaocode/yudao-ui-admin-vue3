import request from '@/config/axios'

/** 管理后台 - IM 数据看板概览 Response VO */
export interface ImStatisticsManagerOverviewRespVO {
  totalUser: number // 用户总数
  newUserToday: number // 今日新增用户数
  totalGroup: number // 群总数
  newGroupToday: number // 今日新建群数
  activeUserDaily: number // 日活用户（今日发过消息的去重用户数）
  activeUserWeekly: number // 周活用户（最近 7 天发过消息的去重用户数）
  activeUserMonthly: number // 月活用户（最近 30 天发过消息的去重用户数）
  privateMessageToday: number // 今日私聊消息数
  groupMessageToday: number // 今日群聊消息数
  privateMessageYesterday: number // 昨日私聊消息数
  groupMessageYesterday: number // 昨日群聊消息数
}

/** 管理后台 - IM 数据看板趋势 Response VO */
export interface ImStatisticsManagerTrendRespVO {
  dates: string[] // 横轴日期序列（yyyy-MM-dd）
  series: Record<string, number[]> // 数据系列：key 为系列名（如 private/group 或 register/active），value 为与 dates 等长的计数数组
}

/** 管理后台 - IM 数据看板内容类型分布项 Response VO */
export interface ImStatisticsManagerMessageTypeRespVO {
  type: number // 消息类型，参见 ImContentTypeEnum 枚举类
  value: number // 消息数
}

/** 管理后台 - IM 数据看板群规模分布项 Response VO */
export interface ImStatisticsManagerGroupSizeRespVO {
  range: string // 区间名称
  count: number // 群数量
}

/** 管理后台 - IM 数据看板 TOP 发送者项 Response VO */
export interface ImStatisticsManagerTopSenderRespVO {
  userId: number // 用户编号
  nickname?: string // 用户昵称
  messageCount: number // 消息数
}

/** 获得 KPI 概览 */
export const getStatisticsOverview = async () => {
  return await request.get<ImStatisticsManagerOverviewRespVO>({
    url: '/im/manager/statistics/overview'
  })
}

/** 获得消息趋势（私聊 + 群聊双线） */
export const getMessageTrend = async (days: number) => {
  return await request.get<ImStatisticsManagerTrendRespVO>({
    url: '/im/manager/statistics/message-trend',
    params: { days }
  })
}

/** 获得用户趋势（新增注册 + 日活双线） */
export const getUserTrend = async (days: number) => {
  return await request.get<ImStatisticsManagerTrendRespVO>({
    url: '/im/manager/statistics/user-trend',
    params: { days }
  })
}

/** 获得内容类型分布（最近 30 天） */
export const getMessageTypeDistribution = async () => {
  return await request.get<ImStatisticsManagerMessageTypeRespVO[]>({
    url: '/im/manager/statistics/message-type-distribution'
  })
}

/** 获得群规模分布 */
export const getGroupSizeDistribution = async () => {
  return await request.get<ImStatisticsManagerGroupSizeRespVO[]>({
    url: '/im/manager/statistics/group-size-distribution'
  })
}

/** 获得消息 TOP 发送者（最近 30 天） */
export const getTopSenders = async () => {
  return await request.get<ImStatisticsManagerTopSenderRespVO[]>({
    url: '/im/manager/statistics/top-senders'
  })
}
