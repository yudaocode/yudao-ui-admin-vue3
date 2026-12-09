import request from '@/config/axios'

/** ERP 采购全局统计 Response VO */
export interface ErpPurchaseSummaryRespVO {
  todayPrice: number // 今日采购金额
  yesterdayPrice: number // 昨日采购金额
  monthPrice: number // 本月采购金额
  yearPrice: number // 今年采购金额
}

/** ERP 采购某个时间段的统计 Response VO */
export interface ErpPurchaseTimeSummaryRespVO {
  time: string // 时间
  price: number // 采购金额
}

/** 查询采购统计 */
export const getPurchaseSummary = async () => {
  return await request.get<ErpPurchaseSummaryRespVO>({ url: `/erp/purchase-statistics/summary` })
}

/** 查询采购时间段统计 */
export const getPurchaseTimeSummary = async () => {
  return await request.get<ErpPurchaseTimeSummaryRespVO[]>({
    url: `/erp/purchase-statistics/time-summary`
  })
}
