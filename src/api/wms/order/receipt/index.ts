import type { WmsReceiptOrderDetailRespVO } from '@/api/wms/order/receipt/detail'
import request from '@/config/axios'

/** WMS 入库单分页 Request VO */
export interface WmsReceiptOrderPageReqVO extends PageParam {
  no?: string // 入库单号
  status?: number // 单据状态，参见 WmsOrderStatusEnum 枚举
  warehouseId?: number // 仓库编号
  merchantId?: number // 供应商编号
  orderTime?: string[] // 单据日期
  totalQuantityMin?: number // 最小数量
  totalQuantityMax?: number // 最大数量
  totalPriceMin?: number // 最小总金额
  totalPriceMax?: number // 最大总金额
  type?: number // 入库类型，参见 WmsReceiptOrderTypeEnum 枚举
  bizOrderNo?: string // 业务单号
  creator?: string // 创建用户
  updater?: string // 更新用户
  createTime?: string[] // 创建时间
  updateTime?: string[] // 更新时间
}

/** WMS 入库单明细保存 Request VO */
export interface WmsReceiptOrderDetailSaveReqVO {
  id?: number // 编号
  skuId: number // SKU 编号
  quantity: number // 入库数量
  price?: number // 单价
  totalPrice?: number // 行金额
}

/** WMS 入库单保存 Request VO */
export interface WmsReceiptOrderSaveReqVO {
  id?: number // 编号
  no: string // 入库单号
  type: number // 入库类型，参见 WmsReceiptOrderTypeEnum 枚举
  orderTime: string // 单据日期
  bizOrderNo?: string // 业务单号
  merchantId?: number // 供应商编号
  remark?: string // 备注
  warehouseId: number // 仓库编号
  details?: WmsReceiptOrderDetailSaveReqVO[] // 入库明细
}

/** WMS 入库单 Response VO */
export interface WmsReceiptOrderRespVO {
  id: number // 编号
  no: string // 入库单号
  type: number // 入库类型
  orderTime: string // 单据日期
  status: number // 入库状态
  bizOrderNo?: string // 业务单号
  merchantId?: number // 供应商编号
  merchantName?: string // 供应商名称
  remark?: string // 备注
  warehouseId: number // 仓库编号
  warehouseName?: string // 仓库名称
  totalQuantity: number // 入库数量
  totalPrice?: number // 总金额
  details?: WmsReceiptOrderDetailRespVO[] // 入库明细
  createTime: Date // 创建时间
  creator?: string // 创建者
  creatorName?: string // 创建者名称
  updateTime: Date // 更新时间
  updater?: string // 更新者
  updaterName?: string // 更新者名称
}

/** 查询入库单分页 */
export const getReceiptOrderPage = async (params: WmsReceiptOrderPageReqVO) => {
  return await request.get<PageResult<WmsReceiptOrderRespVO[]>>({ url: '/wms/receipt-order/page', params })
}

/** 查询入库单详情 */
export const getReceiptOrder = async (id: number) => {
  return await request.get<WmsReceiptOrderRespVO>({ url: '/wms/receipt-order/get?id=' + id })
}

/** 查询入库单明细 */
export const getReceiptOrderDetailListByOrderId = async (orderId: number) => {
  return await request.get<WmsReceiptOrderDetailRespVO[]>({
    url: '/wms/receipt-order-detail/list-by-order-id?orderId=' + orderId
  })
}

/** 新增入库单 */
export const createReceiptOrder = async (data: WmsReceiptOrderSaveReqVO) => {
  return await request.post<number>({ url: '/wms/receipt-order/create', data })
}

/** 修改入库单 */
export const updateReceiptOrder = async (data: WmsReceiptOrderSaveReqVO) => {
  return await request.put<boolean>({ url: '/wms/receipt-order/update', data })
}

/** 完成入库 */
export const completeReceiptOrder = async (id: number) => {
  return await request.put<boolean>({ url: '/wms/receipt-order/complete?id=' + id })
}

/** 作废入库单 */
export const cancelReceiptOrder = async (id: number) => {
  return await request.put<boolean>({ url: '/wms/receipt-order/cancel?id=' + id })
}

/** 删除入库单 */
export const deleteReceiptOrder = async (id: number) => {
  return await request.delete<boolean>({ url: '/wms/receipt-order/delete?id=' + id })
}

/** 导出入库单 */
export const exportReceiptOrder = async (params: WmsReceiptOrderPageReqVO) => {
  return await request.download({ url: '/wms/receipt-order/export-excel', params })
}
