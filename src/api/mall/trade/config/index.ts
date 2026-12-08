import request from '@/config/axios'

/** 交易中心配置 Response VO */
export interface TradeConfigRespVO {
  afterSaleRefundReasons: string[] // 售后的退款理由
  afterSaleReturnReasons: string[] // 售后的退货理由
  deliveryExpressFreeEnabled: boolean // 是否启用全场包邮
  deliveryExpressFreePrice: number // 全场包邮的最小金额
  deliveryPickUpEnabled: boolean // 是否开启自提
  brokerageEnabled: boolean // 是否启用分佣
  brokerageEnabledCondition: number // 分佣模式
  brokerageBindMode: number // 分销关系绑定模式
  brokeragePosterUrls: string[] // 分销海报图地址数组
  brokerageFirstPercent: number // 一级返佣比例
  brokerageSecondPercent: number // 二级返佣比例
  brokerageWithdrawMinPrice: number // 用户提现最低金额
  brokerageWithdrawFeePercent: number // 用户提现手续费百分比
  brokerageFrozenDays: number // 佣金冻结时间(天)
  brokerageWithdrawTypes: number[] // 提现方式
  id: number // 自增主键
  tencentLbsKey: string // 腾讯地图 KEY
}

/** 交易中心配置更新 Request VO */
export interface TradeConfigSaveReqVO {
  afterSaleRefundReasons: string[] // 售后的退款理由
  afterSaleReturnReasons: string[] // 售后的退货理由
  deliveryExpressFreeEnabled: boolean // 是否启用全场包邮
  deliveryExpressFreePrice: number // 全场包邮的最小金额
  deliveryPickUpEnabled: boolean // 是否开启自提
  brokerageEnabled: boolean // 是否启用分佣
  brokerageEnabledCondition: number // 分佣模式
  brokerageBindMode: number // 分销关系绑定模式
  brokeragePosterUrls?: string[] // 分销海报图地址数组
  brokerageFirstPercent: number // 一级返佣比例
  brokerageSecondPercent: number // 二级返佣比例
  brokerageWithdrawMinPrice: number // 用户提现最低金额
  brokerageWithdrawFeePercent: number // 用户提现手续费百分比
  brokerageFrozenDays: number // 佣金冻结时间(天)
  brokerageWithdrawTypes: number[] // 提现方式
}

/** 获得交易中心配置 */
export const getConfig = async () => {
  return await request.get<TradeConfigRespVO>({ url: '/trade/config/get' })
}

/** 更新交易中心配置 */
export const updateConfig = async (data: TradeConfigSaveReqVO) => {
  return await request.put<boolean>({ url: '/trade/config/save', data })
}
