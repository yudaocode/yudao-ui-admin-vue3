import request from '@/config/axios'

/** MES 产品收货单分页 Request VO */
export interface MesWmProductReceiptPageReqVO extends PageParam {
  code?: string // 收货单编码
  name?: string // 收货单名称
  workOrderId?: number // 生产工单编号
  itemId?: number // 产品物料编号
}

/** MES 产品收货单新增/修改 Request VO */
export interface MesWmProductReceiptSaveReqVO {
  id?: number // 编号
  code: string // 收货单编码
  name: string // 收货单名称
  workOrderId?: number // 生产工单编号
  receiptDate: string // 收货日期
  remark?: string // 备注
}

/** MES 产品收货单 Response VO */
export interface MesWmProductReceiptRespVO {
  id: number // 编号
  code: string // 收货单编码
  name?: string // 收货单名称
  workOrderId?: number // 生产工单编号
  workOrderCode?: string // 生产工单编码
  itemId?: number // 产品物料编号
  itemCode?: string // 产品物料编码
  itemName?: string // 产品物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  receiptDate?: string // 收货日期
  status: number // 状态
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询产品收货单分页 */
export const getProductReceiptPage = async (params: MesWmProductReceiptPageReqVO) => {
  return await request.get<PageResult<MesWmProductReceiptRespVO[]>>({
    url: '/mes/wm/product-receipt/page',
    params
  })
}

/** 查询产品收货单 */
export const getProductReceipt = async (id: number) => {
  return await request.get<MesWmProductReceiptRespVO>({
    url: '/mes/wm/product-receipt/get?id=' + id
  })
}

/** 新增产品收货单 */
export const createProductReceipt = async (data: MesWmProductReceiptSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/product-receipt/create', data })
}

/** 更新产品收货单 */
export const updateProductReceipt = async (data: MesWmProductReceiptSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/product-receipt/update', data })
}

/** 删除产品收货单 */
export const deleteProductReceipt = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/product-receipt/delete?id=' + id })
}

/** 提交产品收货单 */
export const submitProductReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-receipt/submit?id=' + id })
}

/** 执行上架 */
export const stockProductReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-receipt/stock?id=' + id })
}

/** 执行入库 */
export const finishProductReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-receipt/finish?id=' + id })
}

/** 取消产品收货单 */
export const cancelProductReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-receipt/cancel?id=' + id })
}

/** 校验产品收货单明细数量 */
export const checkProductReceiptQuantity = async (id: number) => {
  return await request.get<boolean>({ url: '/mes/wm/product-receipt/check-quantity?id=' + id })
}

/** 导出产品收货单 Excel */
export const exportProductReceipt = async (params: MesWmProductReceiptPageReqVO) => {
  return await request.download({ url: '/mes/wm/product-receipt/export-excel', params })
}
