import request from '@/config/axios'

/** MES 采购入库单行分页 Request VO */
export interface MesWmItemReceiptLinePageReqVO extends PageParam {
  receiptId?: number // 入库单编号
  vendorId?: number // 供应商编号
  receiptIds?: number[] // 入库单编号列表（内部使用，供应商过滤时自动填充）
}

/** MES 采购入库单行新增/修改 Request VO */
export interface MesWmItemReceiptLineSaveReqVO {
  id?: number // 编号
  receiptId: number // 入库单编号
  arrivalNoticeLineId?: number // 到货通知单行编号
  itemId: number // 物料编号
  receivedQuantity: number // 入库数量
  productionDate?: string // 生产日期
  expireDate?: string // 有效期
  lotNumber?: string // 生产批号
  remark?: string // 备注
}

/** MES 采购入库单行 Response VO */
export interface MesWmItemReceiptLineRespVO {
  id: number // 编号
  receiptId: number // 入库单编号
  receiptCode?: string // 入库单编码
  purchaseOrderCode?: string // 采购订单号
  arrivalNoticeLineId?: number // 到货通知单行编号
  itemId: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  receivedQuantity?: number // 入库数量
  batchId?: number // 批次编号
  batchCode?: string // 批次编码
  productionDate?: string // 生产日期
  expireDate?: string // 有效期
  lotNumber?: string // 生产批号
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询采购入库单行分页 */
export const getItemReceiptLinePage = async (params: MesWmItemReceiptLinePageReqVO) => {
  return await request.get<PageResult<MesWmItemReceiptLineRespVO[]>>({
    url: '/mes/wm/item-receipt-line/page',
    params
  })
}

/** 查询采购入库单行 */
export const getItemReceiptLine = async (id: number) => {
  return await request.get<MesWmItemReceiptLineRespVO>({
    url: '/mes/wm/item-receipt-line/get?id=' + id
  })
}

/** 新增采购入库单行 */
export const createItemReceiptLine = async (data: MesWmItemReceiptLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/item-receipt-line/create', data })
}

/** 更新采购入库单行 */
export const updateItemReceiptLine = async (data: MesWmItemReceiptLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/item-receipt-line/update', data })
}

/** 删除采购入库单行 */
export const deleteItemReceiptLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/item-receipt-line/delete?id=' + id })
}
