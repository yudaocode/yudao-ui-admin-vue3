import request from '@/config/axios'

/** 管理后台 - WMS 首页商品库存排行 Response VO */
export interface WmsHomeInventorySummaryItemRankRespVO {
  id: number // 商品编号
  name: string // 商品名称
  quantity: number // 库存数量
}

/** WMS 首页库存汇总统计 Response VO */
export interface WmsHomeInventorySummaryRespVO {
  totalQuantity: number // 总库存数量
  goodsShareList?: WmsHomeInventorySummaryItemRankRespVO[] // 商品库存占比列表
  warehouseDistributionList?: WmsHomeInventorySummaryWarehouseRankRespVO[] // 仓库库存分布列表
}

/** 管理后台 - WMS 首页仓库库存排行 Response VO */
export interface WmsHomeInventorySummaryWarehouseRankRespVO {
  id: number // 仓库编号
  name: string // 仓库名称
  quantity: number // 库存数量
}

/** WMS 首页单据状态统计 Response VO */
export interface WmsHomeOrderStatusRespVO {
  status: number // 状态值
  count: number // 单据数量
}

/** WMS 首页单据汇总统计 Response VO */
export interface WmsHomeOrderSummaryRespVO {
  type: number // 单据类型
  total: number // 单据总数
  statuses?: WmsHomeOrderStatusRespVO[] // 状态分布
}

/** WMS 首页单据趋势 Response VO */
export interface WmsHomeOrderTrendRespVO {
  time: string | number // 时间
  receiptCount: number // 入库单数量
  shipmentCount: number // 出库单数量
  movementCount: number // 移库单数量
  checkCount: number // 盘库单数量
}

// WMS 首页统计查询参数
export interface WmsHomeStatisticsReqVO {
  warehouseId?: number
  goodsLimit?: number
  warehouseLimit?: number
}

/** 获得首页单据汇总统计 */
export const getOrderSummary = async (params?: WmsHomeStatisticsReqVO) => {
  return await request.get<WmsHomeOrderSummaryRespVO[]>({ url: `/wms/home-statistics/order-summary`, params })
}

/** 获得首页单据趋势 */
export const getOrderTrend = async (
  days?: number,
  params?: WmsHomeStatisticsReqVO
) => {
  return await request.get<WmsHomeOrderTrendRespVO[]>({
    url: `/wms/home-statistics/order-trend`,
    params: { ...params, days }
  })
}

/** 获得首页库存汇总统计 */
export const getInventorySummary = async (
  params?: WmsHomeStatisticsReqVO
) => {
  return await request.get<WmsHomeInventorySummaryRespVO>({ url: `/wms/home-statistics/inventory-summary`, params })
}
