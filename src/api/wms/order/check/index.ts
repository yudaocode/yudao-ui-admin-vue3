import type { WmsCheckOrderDetailRespVO } from '@/api/wms/order/check/detail'
import request from '@/config/axios'

/** WMS 盘库单分页 Request VO */
export interface WmsCheckOrderPageReqVO extends PageParam {
  no?: string // 盘库单号
  status?: number // 单据状态，参见 WmsOrderStatusEnum 枚举
  warehouseId?: number // 仓库编号
  orderTime?: string[] // 单据日期
  totalQuantityMin?: number // 最小盈亏数量
  totalQuantityMax?: number // 最大盈亏数量
  totalPriceMin?: number // 最小总金额
  totalPriceMax?: number // 最大总金额
  actualPriceMin?: number // 最小实际金额
  actualPriceMax?: number // 最大实际金额
  creator?: string // 创建用户
  updater?: string // 更新用户
  createTime?: string[] // 创建时间
  updateTime?: string[] // 更新时间
}

/** WMS 盘库单明细保存 Request VO */
export interface WmsCheckOrderDetailSaveReqVO {
  id?: number // 编号
  skuId: number // SKU 编号
  inventoryId?: number // 库存编号
  receiptTime?: Date // 入库时间
  quantity: number // 账面数量
  checkQuantity: number // 实盘数量
  price?: number // 单价
}

/** WMS 盘库单保存 Request VO */
export interface WmsCheckOrderSaveReqVO {
  id?: number // 编号
  no: string // 盘库单号
  orderTime: string // 单据日期
  remark?: string // 备注
  warehouseId: number // 仓库编号
  details?: WmsCheckOrderDetailSaveReqVO[] // 盘库明细
}

/** WMS 盘库单 Response VO */
export interface WmsCheckOrderRespVO {
  id: number // 编号
  no: string // 盘库单号
  orderTime: string // 单据日期
  status: number // 盘库状态
  remark?: string // 备注
  warehouseId: number // 仓库编号
  warehouseName?: string // 仓库名称
  totalQuantity: number // 盈亏数量
  totalPrice?: number // 总金额（账面金额）
  actualPrice?: number // 实际金额
  details?: WmsCheckOrderDetailRespVO[] // 盘库明细
  createTime: Date // 创建时间
  creator?: string // 创建者
  creatorName?: string // 创建者名称
  updateTime: Date // 更新时间
  updater?: string // 更新者
  updaterName?: string // 更新者名称
}

/** 查询盘库单分页 */
export const getCheckOrderPage = async (params: WmsCheckOrderPageReqVO) => {
  return await request.get<PageResult<WmsCheckOrderRespVO[]>>({ url: '/wms/check-order/page', params })
}

/** 查询盘库单详情 */
export const getCheckOrder = async (id: number) => {
  return await request.get<WmsCheckOrderRespVO>({ url: '/wms/check-order/get?id=' + id })
}

/** 查询盘库单明细 */
export const getCheckOrderDetailListByOrderId = async (orderId: number) => {
  return await request.get<WmsCheckOrderDetailRespVO[]>({
    url: '/wms/check-order-detail/list-by-order-id?orderId=' + orderId
  })
}

/** 新增盘库单 */
export const createCheckOrder = async (data: WmsCheckOrderSaveReqVO) => {
  return await request.post<number>({ url: '/wms/check-order/create', data })
}

/** 修改盘库单 */
export const updateCheckOrder = async (data: WmsCheckOrderSaveReqVO) => {
  return await request.put<boolean>({ url: '/wms/check-order/update', data })
}

/** 完成盘库 */
export const completeCheckOrder = async (id: number) => {
  return await request.put<boolean>({ url: '/wms/check-order/complete?id=' + id })
}

/** 作废盘库单 */
export const cancelCheckOrder = async (id: number) => {
  return await request.put<boolean>({ url: '/wms/check-order/cancel?id=' + id })
}

/** 删除盘库单 */
export const deleteCheckOrder = async (id: number) => {
  return await request.delete<boolean>({ url: '/wms/check-order/delete?id=' + id })
}

/** 导出盘库单 */
export const exportCheckOrder = async (params: WmsCheckOrderPageReqVO) => {
  return await request.download({ url: '/wms/check-order/export-excel', params })
}
