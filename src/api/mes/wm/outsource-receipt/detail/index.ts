import request from '@/config/axios'

/** MES 外协入库明细新增/修改 Request VO */
export interface MesWmOutsourceReceiptDetailSaveReqVO {
  id?: number // 编号
  lineId: number // 入库单行编号
  receiptId: number // 入库单编号
  itemId: number // 物料编号
  quantity: number // 上架数量
  batchId?: number // 批次编号
  warehouseId?: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
  remark?: string // 备注
}

/** MES 外协入库明细 Response VO */
export interface MesWmOutsourceReceiptDetailRespVO {
  id: number // 编号
  lineId: number // 入库单行编号
  receiptId: number // 入库单编号
  itemId: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 上架数量
  batchId?: number // 批次编号
  warehouseId?: number // 仓库编号
  warehouseName?: string // 仓库名称
  locationId?: number // 库区编号
  locationName?: string // 库区名称
  areaId?: number // 库位编号
  areaName?: string // 库位名称
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询外协入库明细列表（按行编号） */
export const getOutsourceReceiptDetailListByLineId = async (lineId: number) => {
  return await request.get<MesWmOutsourceReceiptDetailRespVO[]>({
    url: '/mes/wm/outsource-receipt-detail/list-by-line',
    params: { lineId }
  })
}

/** 查询外协入库明细 */
export const getOutsourceReceiptDetail = async (id: number) => {
  return await request.get<MesWmOutsourceReceiptDetailRespVO | null>({
    url: '/mes/wm/outsource-receipt-detail/get?id=' + id
  })
}

/** 新增外协入库明细 */
export const createOutsourceReceiptDetail = async (data: MesWmOutsourceReceiptDetailSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/outsource-receipt-detail/create', data })
}

/** 更新外协入库明细 */
export const updateOutsourceReceiptDetail = async (data: MesWmOutsourceReceiptDetailSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-receipt-detail/update', data })
}

/** 删除外协入库明细 */
export const deleteOutsourceReceiptDetail = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/outsource-receipt-detail/delete?id=' + id })
}
