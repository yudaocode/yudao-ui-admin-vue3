import type { WmsMovementOrderDetailRespVO } from '@/api/wms/order/movement/detail'
import request from '@/config/axios'

/** WMS 移库单分页 Request VO */
export interface WmsMovementOrderPageReqVO extends PageParam {
  no?: string // 移库单号
  status?: number // 单据状态，参见 WmsOrderStatusEnum 枚举
  sourceWarehouseId?: number // 来源仓库编号
  targetWarehouseId?: number // 目标仓库编号
  orderTime?: string[] // 单据日期
  totalQuantityMin?: number // 最小数量
  totalQuantityMax?: number // 最大数量
  totalPriceMin?: number // 最小总金额
  totalPriceMax?: number // 最大总金额
  creator?: string // 创建用户
  updater?: string // 更新用户
  createTime?: string[] // 创建时间
  updateTime?: string[] // 更新时间
}

/** WMS 移库单明细保存 Request VO */
export interface WmsMovementOrderDetailSaveReqVO {
  id?: number // 编号
  skuId: number // SKU 编号
  quantity: number // 移库数量
  price?: number // 单价
  totalPrice?: number // 行金额
}

/** WMS 移库单保存 Request VO */
export interface WmsMovementOrderSaveReqVO {
  id?: number // 编号
  no: string // 移库单号
  orderTime: string // 单据日期
  remark?: string // 备注
  sourceWarehouseId: number // 来源仓库编号
  targetWarehouseId: number // 目标仓库编号
  details?: WmsMovementOrderDetailSaveReqVO[] // 移库明细
}

/** WMS 移库单 Response VO */
export interface WmsMovementOrderRespVO {
  id: number // 编号
  no: string // 移库单号
  orderTime: string // 单据日期
  status: number // 移库状态
  remark?: string // 备注
  sourceWarehouseId: number // 来源仓库编号
  sourceWarehouseName?: string // 来源仓库名称
  targetWarehouseId: number // 目标仓库编号
  targetWarehouseName?: string // 目标仓库名称
  totalQuantity: number // 移库数量
  totalPrice?: number // 总金额
  details?: WmsMovementOrderDetailRespVO[] // 移库明细
  createTime: Date // 创建时间
  creator?: string // 创建者
  creatorName?: string // 创建者名称
  updateTime: Date // 更新时间
  updater?: string // 更新者
  updaterName?: string // 更新者名称
}

/** 查询移库单分页 */
export const getMovementOrderPage = async (params: WmsMovementOrderPageReqVO) => {
  return await request.get<PageResult<WmsMovementOrderRespVO[]>>({ url: '/wms/movement-order/page', params })
}

/** 查询移库单详情 */
export const getMovementOrder = async (id: number) => {
  return await request.get<WmsMovementOrderRespVO>({ url: '/wms/movement-order/get?id=' + id })
}

/** 查询移库单明细 */
export const getMovementOrderDetailListByOrderId = async (orderId: number) => {
  return await request.get<WmsMovementOrderDetailRespVO[]>({
    url: '/wms/movement-order-detail/list-by-order-id?orderId=' + orderId
  })
}

/** 新增移库单 */
export const createMovementOrder = async (data: WmsMovementOrderSaveReqVO) => {
  return await request.post<number>({ url: '/wms/movement-order/create', data })
}

/** 修改移库单 */
export const updateMovementOrder = async (data: WmsMovementOrderSaveReqVO) => {
  return await request.put<boolean>({ url: '/wms/movement-order/update', data })
}

/** 完成移库 */
export const completeMovementOrder = async (id: number) => {
  return await request.put<boolean>({ url: '/wms/movement-order/complete?id=' + id })
}

/** 作废移库单 */
export const cancelMovementOrder = async (id: number) => {
  return await request.put<boolean>({ url: '/wms/movement-order/cancel?id=' + id })
}

/** 删除移库单 */
export const deleteMovementOrder = async (id: number) => {
  return await request.delete<boolean>({ url: '/wms/movement-order/delete?id=' + id })
}

/** 导出移库单 */
export const exportMovementOrder = async (params: WmsMovementOrderPageReqVO) => {
  return await request.download({ url: '/wms/movement-order/export-excel', params })
}
