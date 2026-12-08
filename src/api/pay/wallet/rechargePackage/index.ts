import request from '@/config/axios'

/** 充值套餐分页 Request VO */
export interface WalletRechargePackagePageReqVO extends PageParam {
  name?: string // 套餐名
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** 充值套餐创建 Request VO */
export interface WalletRechargePackageCreateReqVO {
  name: string // 套餐名
  payPrice: number // 支付金额
  bonusPrice: number // 赠送金额
  status: number // 状态
}

/** 充值套餐更新 Request VO */
export interface WalletRechargePackageUpdateReqVO {
  id: number // 编号
  name: string // 套餐名
  payPrice: number // 支付金额
  bonusPrice: number // 赠送金额
  status: number // 状态
}

/** 充值套餐 Response VO */
export interface WalletRechargePackageRespVO {
  id: number // 编号
  name: string // 套餐名
  payPrice: number // 支付金额
  bonusPrice: number // 赠送金额
  status: number // 状态
  createTime: Date // 创建时间
}

/** 获得钱包充值套餐分页 */
export const getWalletRechargePackagePage = async (params: WalletRechargePackagePageReqVO) => {
  return await request.get<PageResult<WalletRechargePackageRespVO[]>>({
    url: '/pay/wallet-recharge-package/page',
    params
  })
}

/** 获得钱包充值套餐 */
export const getWalletRechargePackage = async (id: number) => {
  return await request.get<WalletRechargePackageRespVO>({
    url: '/pay/wallet-recharge-package/get?id=' + id
  })
}

/** 创建钱包充值套餐 */
export const createWalletRechargePackage = async (data: WalletRechargePackageCreateReqVO) => {
  return await request.post<number>({ url: '/pay/wallet-recharge-package/create', data })
}

/** 更新钱包充值套餐 */
export const updateWalletRechargePackage = async (data: WalletRechargePackageUpdateReqVO) => {
  return await request.put<boolean>({ url: '/pay/wallet-recharge-package/update', data })
}

/** 删除钱包充值套餐 */
export const deleteWalletRechargePackage = async (id: number) => {
  return await request.delete<boolean>({ url: '/pay/wallet-recharge-package/delete?id=' + id })
}
