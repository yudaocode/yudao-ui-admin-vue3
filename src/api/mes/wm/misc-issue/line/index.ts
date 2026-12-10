import request from '@/config/axios'

/** MES 杂项出库单行分页 Request VO */
export interface MesWmMiscIssueLinePageReqVO extends PageParam {
  issueId?: number // 出库单编号
}

/** MES 杂项出库单行新增/修改 Request VO */
export interface MesWmMiscIssueLineSaveReqVO {
  id?: number // 编号
  issueId: number // 出库单编号
  sourceDocLineId?: number // 来源单据行ID
  materialStockId?: number // 库存记录ID
  itemId: number // 物料编号
  quantity: number // 出库数量
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  warehouseId: number // 仓库编号
  locationId: number // 库区编号
  areaId: number // 库位编号
  remark?: string // 备注
}

/** MES 杂项出库单行 Response VO */
export interface MesWmMiscIssueLineRespVO {
  id: number // 编号
  issueId: number // 出库单编号
  sourceDocLineId?: number // 来源单据行ID
  materialStockId?: number // 库存记录ID
  itemId: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 出库数量
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  warehouseId?: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
  warehouseName?: string // 仓库名称
  locationName?: string // 库区名称
  areaName?: string // 库位名称
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询杂项出库单行分页 */
export const getMiscIssueLinePage = async (params: MesWmMiscIssueLinePageReqVO) => {
  return await request.get<PageResult<MesWmMiscIssueLineRespVO[]>>({
    url: '/mes/wm/misc-issue-line/page',
    params
  })
}

/** 查询杂项出库单行列表 */
export const getMiscIssueLineListByIssueId = async (issueId: number) => {
  return await request.get({ url: '/mes/wm/misc-issue-line/list-by-issue-id?issueId=' + issueId })
}

/** 查询杂项出库单行 */
export const getMiscIssueLine = async (id: number) => {
  return await request.get<MesWmMiscIssueLineRespVO>({
    url: '/mes/wm/misc-issue-line/get?id=' + id
  })
}

/** 新增杂项出库单行 */
export const createMiscIssueLine = async (data: MesWmMiscIssueLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/misc-issue-line/create', data })
}

/** 更新杂项出库单行 */
export const updateMiscIssueLine = async (data: MesWmMiscIssueLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/misc-issue-line/update', data })
}

/** 删除杂项出库单行 */
export const deleteMiscIssueLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/misc-issue-line/delete?id=' + id })
}
