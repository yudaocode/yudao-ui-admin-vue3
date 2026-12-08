import request from '@/config/axios'

/** 支付统计 Response VO */
export interface PaySummaryRespVO {
  rechargePrice: number // 充值金额，单位分
}

/** 获取充值金额 */
export const getWalletRechargePrice = async () => {
  return await request.get<PaySummaryRespVO>({ url: '/statistics/pay/summary' })
}
