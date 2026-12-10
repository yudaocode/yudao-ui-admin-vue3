import request from '@/config/axios'

/** MES 产品收货单明细新增/修改 Request VO */
export interface MesWmProductReceiptDetailSaveReqVO {
  id?: number // 编号
  lineId: number // 收货单行编号
  receiptId: number // 收货单编号
  itemId: number // 物料编号
  quantity: number // 上架数量
  batchId?: number // 批次编号
  warehouseId?: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
  remark?: string // 备注
}

/** MES 产品收货单明细 Response VO */
export interface MesWmProductReceiptDetailRespVO {
  id: number // 编号
  lineId: number // 收货单行编号
  receiptId: number // 收货单编号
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
  createTime: string // 创建时间
}

/** 查询产品入库单明细列表 */
export const getProductReceiptDetailList = async (params: any) => {
  return await request.get({ url: '/mes/wm/product-receipt-detail/list', params })
}

/** 查询产品收货单明细列表（按行编号） */
export const getProductReceiptDetailListByLineId = async (lineId: number) => {
  return await request.get<MesWmProductReceiptDetailRespVO[]>({
    url: '/mes/wm/product-receipt-detail/list-by-line',
    params: { lineId }
  })
}

/** 查询产品收货单明细 */
export const getProductReceiptDetail = async (id: number) => {
  return await request.get<MesWmProductReceiptDetailRespVO>({
    url: '/mes/wm/product-receipt-detail/get?id=' + id
  })
}

/** 新增产品收货单明细 */
export const createProductReceiptDetail = async (data: MesWmProductReceiptDetailSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/product-receipt-detail/create', data })
}

/** 更新产品收货单明细 */
export const updateProductReceiptDetail = async (data: MesWmProductReceiptDetailSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/product-receipt-detail/update', data })
}

/** 删除产品收货单明细 */
export const deleteProductReceiptDetail = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/product-receipt-detail/delete?id=' + id })
}
