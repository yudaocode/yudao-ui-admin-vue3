import request from '@/config/axios'

/** MES 供应商退货明细新增/修改 Request VO */
export interface MesWmReturnVendorDetailSaveReqVO {
  id?: number // 编号
  returnId: number // 退货单编号
  lineId: number // 退货单行编号
  materialStockId?: number // 库存记录编号
  itemId: number // 物料编号
  quantity: number // 退货数量
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  warehouseId?: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
  remark?: string // 备注
}

/** MES 供应商退货明细 Response VO */
export interface MesWmReturnVendorDetailRespVO {
  id: number // 编号
  returnId?: number // 退货单编号
  lineId?: number // 行编号
  materialStockId?: number // 库存记录编号
  itemId?: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 退货数量
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  warehouseId?: number // 仓库编号
  warehouseName?: string // 仓库名称
  locationId?: number // 库区编号
  locationName?: string // 库区名称
  areaId?: number // 库位编号
  areaName?: string // 库位名称
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询供应商退货明细列表（按行编号） */
export const getReturnVendorDetailListByLineId = async (lineId: number) => {
  return await request.get<MesWmReturnVendorDetailRespVO[]>({
    url: '/mes/wm/return-vendor-detail/list-by-line',
    params: { lineId }
  })
}

/** 查询供应商退货明细 */
export const getReturnVendorDetail = async (id: number) => {
  return await request.get<MesWmReturnVendorDetailRespVO | null>({
    url: '/mes/wm/return-vendor-detail/get?id=' + id
  })
}

/** 新增供应商退货明细 */
export const createReturnVendorDetail = async (data: MesWmReturnVendorDetailSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/return-vendor-detail/create', data })
}

/** 更新供应商退货明细 */
export const updateReturnVendorDetail = async (data: MesWmReturnVendorDetailSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/return-vendor-detail/update', data })
}

/** 删除供应商退货明细 */
export const deleteReturnVendorDetail = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/return-vendor-detail/delete?id=' + id })
}
