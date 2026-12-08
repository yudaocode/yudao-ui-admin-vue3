import type { WmsShipmentOrderDetailRespVO } from '@/api/wms/order/shipment/detail'
import request from '@/config/axios'

/** WMS 出库单分页 Request VO */
export interface WmsShipmentOrderPageReqVO extends PageParam {
  no?: string // 出库单号
  status?: number // 单据状态，参见 WmsOrderStatusEnum 枚举
  warehouseId?: number // 仓库编号
  merchantId?: number // 客户编号
  orderTime?: string[] // 单据日期
  totalQuantityMin?: number // 最小数量
  totalQuantityMax?: number // 最大数量
  totalPriceMin?: number // 最小总金额
  totalPriceMax?: number // 最大总金额
  type?: number // 出库类型，参见 WmsShipmentOrderTypeEnum 枚举
  bizOrderNo?: string // 业务单号
  creator?: string // 创建用户
  updater?: string // 更新用户
  createTime?: string[] // 创建时间
  updateTime?: string[] // 更新时间
}

/** WMS 出库单明细保存 Request VO */
export interface WmsShipmentOrderDetailSaveReqVO {
  id?: number // 编号
  skuId: number // SKU 编号
  quantity: number // 出库数量
  price?: number // 单价
  totalPrice?: number // 行金额
}

/** WMS 出库单保存 Request VO */
export interface WmsShipmentOrderSaveReqVO {
  id?: number // 编号
  no: string // 出库单号
  type: number // 出库类型，参见 WmsShipmentOrderTypeEnum 枚举
  orderTime: string // 单据日期
  bizOrderNo?: string // 业务单号
  merchantId?: number // 客户编号
  remark?: string // 备注
  warehouseId: number // 仓库编号
  details?: WmsShipmentOrderDetailSaveReqVO[] // 出库明细
}

/** WMS 出库单 Response VO */
export interface WmsShipmentOrderRespVO {
  id: number // 编号
  no: string // 出库单号
  type: number // 出库类型
  orderTime: string // 单据日期
  status: number // 出库状态
  bizOrderNo?: string // 业务单号
  merchantId?: number // 客户编号
  merchantName?: string // 客户名称
  remark?: string // 备注
  warehouseId: number // 仓库编号
  warehouseName?: string // 仓库名称
  totalQuantity: number // 出库数量
  totalPrice?: number // 总金额
  details?: WmsShipmentOrderDetailRespVO[] // 出库明细
  createTime: Date // 创建时间
  creator?: string // 创建者
  creatorName?: string // 创建者名称
  updateTime: Date // 更新时间
  updater?: string // 更新者
  updaterName?: string // 更新者名称
}

/** 查询出库单分页 */
export const getShipmentOrderPage = async (params: WmsShipmentOrderPageReqVO) => {
  return await request.get<PageResult<WmsShipmentOrderRespVO[]>>({ url: '/wms/shipment-order/page', params })
}

/** 查询出库单详情 */
export const getShipmentOrder = async (id: number) => {
  return await request.get<WmsShipmentOrderRespVO>({ url: '/wms/shipment-order/get?id=' + id })
}

/** 查询出库单明细 */
export const getShipmentOrderDetailListByOrderId = async (orderId: number) => {
  return await request.get<WmsShipmentOrderDetailRespVO[]>({
    url: '/wms/shipment-order-detail/list-by-order-id?orderId=' + orderId
  })
}

/** 新增出库单 */
export const createShipmentOrder = async (data: WmsShipmentOrderSaveReqVO) => {
  return await request.post<number>({ url: '/wms/shipment-order/create', data })
}

/** 修改出库单 */
export const updateShipmentOrder = async (data: WmsShipmentOrderSaveReqVO) => {
  return await request.put<boolean>({ url: '/wms/shipment-order/update', data })
}

/** 完成出库 */
export const completeShipmentOrder = async (id: number) => {
  return await request.put<boolean>({ url: '/wms/shipment-order/complete?id=' + id })
}

/** 作废出库单 */
export const cancelShipmentOrder = async (id: number) => {
  return await request.put<boolean>({ url: '/wms/shipment-order/cancel?id=' + id })
}

/** 删除出库单 */
export const deleteShipmentOrder = async (id: number) => {
  return await request.delete<boolean>({ url: '/wms/shipment-order/delete?id=' + id })
}

/** 导出出库单 */
export const exportShipmentOrder = async (params: WmsShipmentOrderPageReqVO) => {
  return await request.download({ url: '/wms/shipment-order/export-excel', params })
}
