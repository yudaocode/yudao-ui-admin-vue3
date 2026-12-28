import request from '@/config/axios'

/** MES 生产退料明细新增/修改 Request VO */
export interface MesWmReturnIssueDetailSaveReqVO {
  id?: number // 编号
  lineId: number // 退料单行编号
  issueId: number // 退料单编号
  itemId: number // 物料编号
  materialStockId?: number // 库存记录编号
  quantity: number // 退料数量
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  warehouseId: number // 仓库编号
  locationId: number // 库区编号
  areaId: number // 库位编号
  remark?: string // 备注
}

/** MES 生产退料明细 Response VO */
export interface MesWmReturnIssueDetailRespVO {
  id: number // 编号
  issueId?: number // 退料单编号
  lineId?: number // 行编号
  materialStockId?: number // 库存记录编号
  itemId?: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 退料数量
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

/** 查询生产退料明细列表（按行编号） */
export const getReturnIssueDetailListByLineId = async (lineId: number) => {
  return await request.get<MesWmReturnIssueDetailRespVO[]>({
    url: '/mes/wm/return-issue-detail/list-by-line',
    params: { lineId }
  })
}

/** 查询生产退料明细 */
export const getReturnIssueDetail = async (id: number) => {
  return await request.get<MesWmReturnIssueDetailRespVO | null>({
    url: '/mes/wm/return-issue-detail/get?id=' + id
  })
}

/** 新增生产退料明细 */
export const createReturnIssueDetail = async (data: MesWmReturnIssueDetailSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/return-issue-detail/create', data })
}

/** 更新生产退料明细 */
export const updateReturnIssueDetail = async (data: MesWmReturnIssueDetailSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/return-issue-detail/update', data })
}

/** 删除生产退料明细 */
export const deleteReturnIssueDetail = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/return-issue-detail/delete?id=' + id })
}
