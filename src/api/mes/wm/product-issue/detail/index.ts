import request from '@/config/axios'

/** MES 领料出库明细新增/修改 Request VO */
export interface MesWmProductIssueDetailSaveReqVO {
  id?: number // 编号
  lineId: number // 领料单行编号
  issueId: number // 领料单编号
  itemId: number // 物料编号
  materialStockId?: number // 库存记录编号
  quantity: number // 领料数量
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  warehouseId?: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
  remark?: string // 备注
}

/** MES 领料出库明细 Response VO */
export interface MesWmProductIssueDetailRespVO {
  id: number // 编号
  issueId?: number // 领料单编号
  lineId?: number // 行编号
  materialStockId?: number // 库存记录编号
  itemId?: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 领料数量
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

/** 查询领料出库明细列表（按行编号） */
export const getProductIssueDetailListByLineId = async (lineId: number) => {
  return await request.get<MesWmProductIssueDetailRespVO[]>({
    url: '/mes/wm/product-issue-detail/list-by-line',
    params: { lineId }
  })
}

/** 查询领料出库明细 */
export const getProductIssueDetail = async (id: number) => {
  return await request.get<MesWmProductIssueDetailRespVO | null>({
    url: '/mes/wm/product-issue-detail/get?id=' + id
  })
}

/** 新增领料出库明细 */
export const createProductIssueDetail = async (data: MesWmProductIssueDetailSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/product-issue-detail/create', data })
}

/** 更新领料出库明细 */
export const updateProductIssueDetail = async (data: MesWmProductIssueDetailSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/product-issue-detail/update', data })
}

/** 删除领料出库明细 */
export const deleteProductIssueDetail = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/product-issue-detail/delete?id=' + id })
}
