import request from '@/config/axios'

/** 用户钱包明细 Request VO */
export interface PayWalletUserReqVO {
  userId: number // 用户编号
}

/** 会员钱包分页 Request VO */
export interface PayWalletPageReqVO extends PageParam {
  userId?: number // 用户编号
  userType?: number // 用户类型，参见 UserTypeEnum 枚举
  createTime?: string[] // 创建时间
}

/** 修改钱包余额 Request VO */
export interface PayWalletUpdateBalanceReqVO {
  userId: number // 用户编号
  balance: number // 变动余额，正数为增加，负数为减少
}

/** 用户钱包 Response VO */
export interface PayWalletRespVO {
  id: number // 编号
  userId: number // 用户编号
  userType: number // 用户类型，参见 UserTypeEnum 枚举
  balance: number // 余额，单位分
  totalExpense: number // 累计支出，单位分
  totalRecharge: number // 累计充值，单位分
  freezePrice: number // 冻结金额，单位分
  createTime: Date // 创建时间
}

/** 查询用户钱包 */
export const getWallet = async (params: PayWalletUserReqVO) => {
  return await request.get<PayWalletRespVO>({ url: '/pay/wallet/get', params })
}

/** 查询会员钱包分页 */
export const getWalletPage = async (params: PayWalletPageReqVO) => {
  return await request.get<PageResult<PayWalletRespVO>>({ url: '/pay/wallet/page', params })
}

/** 更新会员用户余额 */
export const updateWalletBalance = async (data: PayWalletUpdateBalanceReqVO) => {
  return await request.put<boolean>({ url: '/pay/wallet/update-balance', data })
}
