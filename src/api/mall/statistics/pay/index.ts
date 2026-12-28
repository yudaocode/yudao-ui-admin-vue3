import request from '@/config/axios'

/** 支付统计 Response VO */
export interface PaySummaryRespVO {
  rechargePrice: number // 充值金额，单位：分
}

/** 查询充值金额 */
export const getWalletRechargePrice = async () => {
  return await request.get<PaySummaryRespVO>({ url: '/statistics/pay/summary' })
}
