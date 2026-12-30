import request from '@/config/axios'

/** TMS 首页运营待办 Response VO */
export interface TmsHomeSummaryRespVO {
  todayOrderCount: number // 今日接单数
  pendingDispatchCount: number // 待调度订单数
  inTransitTripCount: number // 在途车次数
  pendingPodCount: number // 待核收回单数
  openExceptionCount: number // 未闭环异常数
  licenseExpiringCount: number // 临期证照数
  licenseExpiredCount: number // 过期证照数
  licenseWarnings: TmsHomeLicenseRespVO[] // 证照到期预警
  statTime: Date // 统计时间
}

/** TMS 首页证照预警 Response VO */
export interface TmsHomeLicenseRespVO {
  ownerType: number // 归属类型，参见 TmsCertOwnerTypeEnum 枚举
  ownerName: string // 归属对象名称
  licenseType: number // 证照类型，参见 TmsCertTypeEnum 枚举
  expireDate?: string // 到期日期
  remainDays?: number // 剩余天数，过期为负数
}

/** TMS 首页经营数据 Response VO */
export interface TmsHomeFinanceRespVO {
  month: string // 月份
  receivableAmount: number // 应收总额，单位：分
  payableAmount: number // 应付总额（含分摊），单位：分
  avgProfitPerTicket?: number // 单票平均毛利，单位：分；无已归集成本时为空
  ticketCount: number // 有效订单数
  costedTicketCount: number // 成本已归集订单数
  statTime: Date // 统计时间
}

/** 查询运营待办统计 */
export const getHomeSummary = async () => {
  return await request.get<TmsHomeSummaryRespVO>({ url: '/tms/home/get-summary' })
}

/** 查询经营趋势 */
export const getFinanceTrend = async (months: number) => {
  return await request.get<TmsHomeFinanceRespVO[]>({
    url: '/tms/home/get-finance-trend',
    params: { months }
  })
}
