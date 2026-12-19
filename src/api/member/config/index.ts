import request from '@/config/axios'

/** 会员配置保存 Request VO */
export interface MemberConfigSaveReqVO {
  pointTradeDeductEnable: boolean // 积分抵扣开关
  pointTradeDeductUnitPrice: number // 积分抵扣，单位：分
  pointTradeDeductMaxPrice: number // 积分抵扣最大值
  pointTradeGivePoint: number // 1 元赠送多少分
}

/** 会员配置 Response VO */
export interface MemberConfigRespVO {
  id: number // 自增主键
  pointTradeDeductEnable: boolean // 积分抵扣开关
  pointTradeDeductUnitPrice: number // 积分抵扣，单位：分
  pointTradeDeductMaxPrice: number // 积分抵扣最大值
  pointTradeGivePoint: number // 1 元赠送多少分
}

/** 保存会员配置 */
export const saveConfig = async (data: MemberConfigSaveReqVO) => {
  return await request.put<boolean>({ url: '/member/config/save', data })
}

/** 查询会员配置 */
export const getConfig = async () => {
  return await request.get<MemberConfigRespVO | null>({ url: '/member/config/get' })
}
