import request from '@/config/axios'

/** 钱包流水分页 Request VO */
export interface PayWalletTransactionPageReqVO extends PageParam {
  walletId?: number // 钱包编号
  userId?: number // 用户编号
  userType?: number // 用户类型，参见 UserTypeEnum 枚举
}

/** 钱包流水分页 Response VO */
export interface PayWalletTransactionRespVO {
  id: number // 编号
  walletId: number // 钱包编号
  bizType: number // 业务分类，参见 PayWalletBizTypeEnum 枚举
  price: number // 交易金额，单位分
  title: string // 流水标题
  balance: number // 交易后的余额，单位分
  createTime: Date // 交易时间
}

/** 查询钱包流水分页 */
export const getWalletTransactionPage = async (params: PayWalletTransactionPageReqVO) => {
  return await request.get<PageResult<PayWalletTransactionRespVO>>({
    url: '/pay/wallet-transaction/page',
    params
  })
}
