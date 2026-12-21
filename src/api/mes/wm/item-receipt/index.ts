import request from '@/config/axios'

/** MES 采购入库单分页 Request VO */
export interface MesWmItemReceiptPageReqVO extends PageParam {
  code?: string // 入库单编码
  name?: string // 入库单名称
  vendorId?: number // 供应商编号
  receiptDate?: string[] // 入库日期
}

/** MES 采购入库单新增/修改 Request VO */
export interface MesWmItemReceiptSaveReqVO {
  id?: number // 编号
  code: string // 入库单编码
  name: string // 入库单名称
  iqcId?: number // 来料检验单编号
  noticeId?: number // 到货通知单编号
  vendorId: number // 供应商编号
  receiptDate: Date // 入库日期
  purchaseOrderCode?: string // 采购订单号
  remark?: string // 备注
}

/** MES 采购入库单 Response VO */
export interface MesWmItemReceiptRespVO {
  id: number // 编号
  code: string // 入库单编码
  name?: string // 入库单名称
  iqcId?: number // 来料检验单编号
  iqcCode?: string // 来料检验单编码
  noticeId?: number // 到货通知单编号
  noticeCode?: string // 到货通知单编码
  purchaseOrderCode?: string // 采购订单号
  vendorId?: number // 供应商编号
  vendorName?: string // 供应商名称
  receiptDate?: Date // 入库日期
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询采购入库单分页 */
export const getItemReceiptPage = async (params: MesWmItemReceiptPageReqVO) => {
  return await request.get<PageResult<MesWmItemReceiptRespVO>>({
    url: '/mes/wm/item-receipt/page',
    params
  })
}

/** 查询采购入库单 */
export const getItemReceipt = async (id: number) => {
  return await request.get<MesWmItemReceiptRespVO | null>({
    url: '/mes/wm/item-receipt/get?id=' + id
  })
}

/** 新增采购入库单 */
export const createItemReceipt = async (data: MesWmItemReceiptSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/item-receipt/create', data })
}

/** 更新采购入库单 */
export const updateItemReceipt = async (data: MesWmItemReceiptSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/item-receipt/update', data })
}

/** 删除采购入库单 */
export const deleteItemReceipt = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/item-receipt/delete?id=' + id })
}

/** 提交采购入库单 */
export const submitItemReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/item-receipt/submit?id=' + id })
}

/** 执行上架 */
export const stockItemReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/item-receipt/stock?id=' + id })
}

/** 执行入库 */
export const finishItemReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/item-receipt/finish?id=' + id })
}

/** 取消采购入库单 */
export const cancelItemReceipt = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/item-receipt/cancel?id=' + id })
}

/** 导出采购入库单 Excel */
export const exportItemReceipt = async (params: MesWmItemReceiptPageReqVO) => {
  return await request.download({ url: '/mes/wm/item-receipt/export-excel', params })
}
