import request from '@/config/axios'

/** MES 销售出库单分页 Request VO */
export interface MesWmProductSalesPageReqVO extends PageParam {
  code?: string // 出库单号
  name?: string // 出库单名称
  salesOrderCode?: string // 销售订单编号
  clientId?: number // 客户编号
  status?: number // 状态
  shipmentDate?: string[] // 计划发货日期
}

/** MES 销售出库单填写运单 Request VO */
export interface MesWmProductSalesShippingReqVO {
  id: number // 编号
  carrier?: string // 承运商
  shippingNumber?: string // 运输单号
}

/** MES 销售出库单新增/修改 Request VO */
export interface MesWmProductSalesSaveReqVO {
  id?: number // 编号
  code: string // 出库单号
  name: string // 出库单名称
  clientId: number // 客户ID
  salesOrderCode?: string // 销售订单号
  salesDate: Date // 出库日期
  noticeId?: number // 发货通知单ID
  contactName?: string // 收货人
  contactTelephone?: string // 联系方式
  contactAddress?: string // 收货地址
  carrier?: string // 承运商
  shippingNumber?: string // 运输单号
  remark?: string // 备注
}

/** MES 销售出库单 Response VO */
export interface MesWmProductSalesRespVO {
  id: number // 编号
  code: string // 出库单号
  name?: string // 出库单名称
  clientId?: number // 客户ID
  clientName?: string // 客户名称
  salesOrderCode?: string // 销售订单号
  salesDate?: Date // 出库日期
  noticeId?: number // 发货通知单ID
  noticeCode?: string // 发货通知单编号
  clientCode?: string // 客户编码
  contactName?: string // 收货人
  contactTelephone?: string // 联系方式
  contactAddress?: string // 收货地址
  carrier?: string // 承运商
  shippingNumber?: string // 运输单号
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询销售出库单分页 */
export const getProductSalesPage = async (params: MesWmProductSalesPageReqVO) => {
  return await request.get<PageResult<MesWmProductSalesRespVO>>({
    url: '/mes/wm/product-sales/page',
    params
  })
}

/** 查询销售出库单 */
export const getProductSales = async (id: number) => {
  return await request.get<MesWmProductSalesRespVO | null>({
    url: '/mes/wm/product-sales/get?id=' + id
  })
}

/** 新增销售出库单 */
export const createProductSales = async (data: MesWmProductSalesSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/product-sales/create', data })
}

/** 更新销售出库单 */
export const updateProductSales = async (data: MesWmProductSalesSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/product-sales/update', data })
}

/** 删除销售出库单 */
export const deleteProductSales = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/product-sales/delete?id=' + id })
}

/** 提交销售出库单 */
export const submitProductSales = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-sales/submit?id=' + id })
}

/** 校验销售出库单数量 */
export const checkProductSalesQuantity = async (id: number) => {
  return await request.get<boolean>({ url: '/mes/wm/product-sales/check-quantity?id=' + id })
}

/** 执行拣货 */
export const stockProductSales = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-sales/stock?id=' + id })
}

/** 填写运单 */
export const shippingProductSales = async (data: MesWmProductSalesShippingReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/product-sales/shipping', data })
}

/** 执行出库 */
export const finishProductSales = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-sales/finish?id=' + id })
}

/** 取消销售出库单 */
export const cancelProductSales = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-sales/cancel?id=' + id })
}

/** 导出销售出库单 Excel */
export const exportProductSales = async (params: MesWmProductSalesPageReqVO) => {
  return await request.download({ url: '/mes/wm/product-sales/export-excel', params })
}
