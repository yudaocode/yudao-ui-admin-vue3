import type { DataComparisonRespVO } from '@/api/mall/statistics/common'

import dayjs from 'dayjs'

import request from '@/config/axios'
import { formatDateTime } from '@/utils/date'

/** 交易统计 Response VO */
export interface TradeSummaryRespVO {
  yesterdayOrderCount: number // 昨日订单数量
  yesterdayPayPrice: number // 昨日支付金额
  monthOrderCount: number // 本月订单数量
  monthPayPrice: number // 本月支付金额
}

/** 交易状况 Request VO */
export interface TradeTrendReqVO {
  times?: string[] // 时间范围
}

/** 交易状况统计 Response VO */
export interface TradeTrendSummaryRespVO {
  date: string // 日期
  turnoverPrice: number // 营业额
  orderPayPrice: number // 订单支付金额
  walletPayPrice: number // 余额支付金额
  afterSaleRefundPrice: number // 订单退款金额
  brokerageSettlementPrice: number // 支付佣金金额
  rechargePrice: number // 充值金额
  expensePrice: number // 支出金额
}

/** 交易订单数量 Response VO */
export interface TradeOrderCountRespVO {
  undelivered: number // 待发货
  pickUp: number // 待核销
  afterSaleApply: number // 退款中
  auditingWithdraw: number // 提现待审核
}

/** 交易订单统计 Response VO */
export interface TradeOrderSummaryRespVO {
  orderPayCount: number // 支付订单商品数
  orderPayPrice: number // 总支付金额
}

/** 交易订单量趋势统计 Request VO */
export interface TradeOrderTrendReqVO {
  type: number // 日期范围类型
  beginTime?: Date // 起始时间
  endTime?: Date // 截止时间
}

/** 订单量趋势统计 Response VO */
export interface TradeOrderTrendRespVO {
  date: string // 日期
  orderPayCount: number // 订单数量
  orderPayPrice: number // 订单支付金额
}

/** 查询交易统计 */
export const getTradeSummaryComparison = async () => {
  return await request.get<DataComparisonRespVO<TradeSummaryRespVO>>({
    url: '/statistics/trade/summary'
  })
}

/** 查询交易状况统计 */
export const getTradeStatisticsAnalyse = (params: TradeTrendReqVO) => {
  return request.get<DataComparisonRespVO<TradeTrendSummaryRespVO>>({
    url: '/statistics/trade/analyse',
    params: formatDateParam(params)
  })
}

/** 查询交易状况明细列表 */
export const getTradeStatisticsList = (params: TradeTrendReqVO) => {
  return request.get<TradeTrendSummaryRespVO[]>({
    url: '/statistics/trade/list',
    params: formatDateParam(params)
  })
}

/** 导出交易状况明细 Excel */
export const exportTradeStatistics = (params: TradeTrendReqVO) => {
  return request.download({
    url: '/statistics/trade/export-excel',
    params: formatDateParam(params)
  })
}

/** 查询交易订单数量 */
export const getOrderCount = async () => {
  return await request.get<TradeOrderCountRespVO>({ url: '/statistics/trade/order-count' })
}

/** 查询交易订单支付对照 */
export const getOrderComparison = async () => {
  return await request.get<DataComparisonRespVO<TradeOrderSummaryRespVO>>({
    url: '/statistics/trade/order-comparison'
  })
}

/** 查询订单量趋势统计 */
export const getOrderCountTrendComparison = (
  type: number,
  beginTime: dayjs.ConfigType,
  endTime: dayjs.ConfigType
) => {
  return request.get<DataComparisonRespVO<TradeOrderTrendRespVO>[]>({
    url: '/statistics/trade/order-count-trend',
    params: { type, beginTime: formatDateTime(beginTime), endTime: formatDateTime(endTime) }
  })
}

/** 时间参数需要格式化, 确保接口能识别 */
const formatDateParam = (params: TradeTrendReqVO) => {
  return {
    times: [formatDateTime(params.times![0]), formatDateTime(params.times![1])]
  } as TradeTrendReqVO
}
