import request from '@/config/axios'

/** MES 销售退货明细新增/修改 Request VO */
export interface MesWmReturnSalesDetailSaveReqVO {
  id?: number // 明细ID
  returnId: number // 退货单ID
  lineId: number // 行ID
  itemId: number // 物料ID
  quantity: number // 数量
  batchId?: number // 批次ID
  batchCode?: string // 批次号
  warehouseId: number // 仓库ID
  locationId: number // 库区ID
  areaId: number // 库位ID
  remark?: string // 备注
}

/** MES 销售退货明细 Response VO */
export interface MesWmReturnSalesDetailRespVO {
  id: number // 明细ID
  returnId: number // 退货单ID
  lineId: number // 行ID
  itemId: number // 物料ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  itemSpecification?: string // 物料规格
  itemUnit?: string // 计量单位
  quantity: number // 数量
  batchId?: number // 批次ID
  batchCode?: string // 批次号
  warehouseId: number // 仓库ID
  warehouseCode?: string // 仓库编码
  warehouseName?: string // 仓库名称
  locationId: number // 库区ID
  locationCode?: string // 库区编码
  locationName?: string // 库区名称
  areaId: number // 库位ID
  areaCode?: string // 库位编码
  areaName?: string // 库位名称
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询销售退货明细列表（按行编号） */
export const getReturnSalesDetailListByLineId = async (lineId: number) => {
  return await request.get<MesWmReturnSalesDetailRespVO[]>({
    url: '/mes/wm/return-sales-detail/list-by-line',
    params: { lineId }
  })
}

/** 查询销售退货明细 */
export const getReturnSalesDetail = async (id: number) => {
  return await request.get<MesWmReturnSalesDetailRespVO | null>({
    url: '/mes/wm/return-sales-detail/get?id=' + id
  })
}

/** 新增销售退货明细 */
export const createReturnSalesDetail = async (data: MesWmReturnSalesDetailSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/return-sales-detail/create', data })
}

/** 更新销售退货明细 */
export const updateReturnSalesDetail = async (data: MesWmReturnSalesDetailSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/return-sales-detail/update', data })
}

/** 删除销售退货明细 */
export const deleteReturnSalesDetail = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/return-sales-detail/delete?id=' + id })
}
