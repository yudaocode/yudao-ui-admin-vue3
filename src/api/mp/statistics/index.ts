import request from '@/config/axios'

/** 管理后台 - 获得统计数据 Request VO */
export interface MpStatisticsGetReqVO {
  accountId: number // 公众号账号的编号
  date: string[] // 查询时间范围
}

/** 管理后台 - 某一天的粉丝增减数据 Response VO */
export interface MpStatisticsUserSummaryRespVO {
  refDate: Date // 日期
  userSource: number // 粉丝来源
  newUser: number // 新关注的粉丝数量
  cancelUser: number // 取消关注的粉丝数量
}

/** 管理后台 - 某一天的消息发送概况数据 Response VO */
export interface MpStatisticsUserCumulateRespVO {
  refDate: Date // 日期
  cumulateUser: number // 累计粉丝量
}

/** 管理后台 - 某一天的粉丝增减数据 Response VO */
export interface MpStatisticsUpstreamMessageRespVO {
  refDate: Date // 日期
  messageUser: number // 上行发送了（向公众号发送了）消息的粉丝数
  messageCount: number // 上行发送了消息的消息总数
}

/** 管理后台 - 某一天的接口分析数据 Response VO */
export interface MpStatisticsInterfaceSummaryRespVO {
  refDate: Date // 日期
  callbackCount: number // 通过服务器配置地址获得消息后，被动回复粉丝消息的次数
  failCount: number // 上述动作的失败次数
  totalTimeCost: number // 总耗时，除以 callback_count 即为平均耗时
  maxTimeCost: number // 最大耗时
}

/** 获取消息发送概况数据 */
export const getUpstreamMessage = (query: MpStatisticsGetReqVO) => {
  return request.get<MpStatisticsUpstreamMessageRespVO[]>({
    url: '/mp/statistics/upstream-message',
    params: query
  })
}

/** 用户增减数据 */
export const getUserSummary = (query: MpStatisticsGetReqVO) => {
  return request.get<MpStatisticsUserSummaryRespVO[]>({
    url: '/mp/statistics/user-summary',
    params: query
  })
}

/** 获得用户累计数据 */
export const getUserCumulate = (query: MpStatisticsGetReqVO) => {
  return request.get<MpStatisticsUserCumulateRespVO[]>({
    url: '/mp/statistics/user-cumulate',
    params: query
  })
}

/** 获得接口分析数据 */
export const getInterfaceSummary = (query: MpStatisticsGetReqVO) => {
  return request.get<MpStatisticsInterfaceSummaryRespVO[]>({
    url: '/mp/statistics/interface-summary',
    params: query
  })
}
