import request from '@/config/axios'

/** 充值套餐分页 Request VO */
export interface WalletRechargePackagePageReqVO extends PageParam {
  name?: string // 套餐名
  status?: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 充值套餐创建/修改 Request VO */
export interface WalletRechargePackageSaveReqVO {
  id?: number // 编号
  name: string // 套餐名
  payPrice: number // 支付金额
  bonusPrice: number // 赠送金额
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 充值套餐 Response VO */
export interface WalletRechargePackageRespVO {
  id: number // 编号
  name: string // 套餐名
  payPrice: number // 支付金额
  bonusPrice: number // 赠送金额
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询钱包充值套餐分页 */
export const getWalletRechargePackagePage = async (params: WalletRechargePackagePageReqVO) => {
  return await request.get<PageResult<WalletRechargePackageRespVO>>({
    url: '/pay/wallet-recharge-package/page',
    params
  })
}

/** 查询钱包充值套餐 */
export const getWalletRechargePackage = async (id: number) => {
  return await request.get<WalletRechargePackageRespVO>({
    url: '/pay/wallet-recharge-package/get?id=' + id
  })
}

/** 新增钱包充值套餐 */
export const createWalletRechargePackage = async (data: WalletRechargePackageSaveReqVO) => {
  return await request.post<number>({ url: '/pay/wallet-recharge-package/create', data })
}

/** 更新钱包充值套餐 */
export const updateWalletRechargePackage = async (data: WalletRechargePackageSaveReqVO) => {
  return await request.put<boolean>({ url: '/pay/wallet-recharge-package/update', data })
}

/** 删除钱包充值套餐 */
export const deleteWalletRechargePackage = async (id: number) => {
  return await request.delete<boolean>({ url: '/pay/wallet-recharge-package/delete?id=' + id })
}
