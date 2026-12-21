import request from '@/config/axios'

/** MES 杂项入库单行新增/修改 Request VO */
export interface MesWmMiscReceiptLineSaveReqVO {
  id?: number // 编号
  receiptId: number // 入库单编号
  itemId: number // 物料编号
  quantity: number // 入库数量
  batchCode?: string // 批次号
  warehouseId: number // 仓库编号
  locationId: number // 库区编号
  areaId: number // 库位编号
  remark?: string // 备注
}

/** MES 杂项入库单行 Response VO */
export interface MesWmMiscReceiptLineRespVO {
  id: number // 编号
  receiptId?: number // 入库单编号
  itemId?: number // 物料编号
  quantity?: number // 入库数量
  batchCode?: string // 批次号
  warehouseId?: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  warehouseName?: string // 仓库名称
  locationName?: string // 库区名称
  areaName?: string // 库位名称
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询杂项入库单行 */
export const getMiscReceiptLine = async (id: number) => {
  return await request.get<MesWmMiscReceiptLineRespVO | null>({
    url: '/mes/wm/misc-receipt-line/get?id=' + id
  })
}

/** 查询杂项入库单行列表 */
export const getMiscReceiptLineListByReceiptId = async (receiptId: number) => {
  return await request.get<MesWmMiscReceiptLineRespVO[]>({
    url: '/mes/wm/misc-receipt-line/list-by-receipt-id?receiptId=' + receiptId
  })
}

/** 新增杂项入库单行 */
export const createMiscReceiptLine = async (data: MesWmMiscReceiptLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/misc-receipt-line/create', data })
}

/** 更新杂项入库单行 */
export const updateMiscReceiptLine = async (data: MesWmMiscReceiptLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-receipt-line/update', data })
}

/** 删除杂项入库单行 */
export const deleteMiscReceiptLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/misc-receipt-line/delete?id=' + id })
}
