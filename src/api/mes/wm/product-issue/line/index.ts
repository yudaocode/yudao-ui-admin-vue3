import request from '@/config/axios'

/** MES 领料出库单行分页 Request VO */
export interface MesWmProductIssueLinePageReqVO extends PageParam {
  issueId?: number // 领料单编号
}

/** MES 领料出库单行 Save Request VO */
export interface MesWmProductIssueLineSaveReqVO {
  id?: number // 行ID
  issueId: number // 领料单ID
  itemId: number // 物料ID
  quantity: number // 领料数量
  batchId?: number // 批次ID
  remark?: string // 备注
}

/** MES 领料出库单行 Response VO */
export interface MesWmProductIssueLineRespVO {
  id: number // 行ID
  issueId?: number // 领料单ID
  itemId?: number // 物料ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 领料数量
  batchId?: number // 批次ID
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询领料出库单行分页 */
export const getProductIssueLinePage = async (params: MesWmProductIssueLinePageReqVO) => {
  return await request.get<PageResult<MesWmProductIssueLineRespVO>>({
    url: '/mes/wm/product-issue-line/page',
    params
  })
}

/** 查询领料出库单行 */
export const getProductIssueLine = async (id: number) => {
  return await request.get<MesWmProductIssueLineRespVO | null>({
    url: '/mes/wm/product-issue-line/get?id=' + id
  })
}

/** 新增领料出库单行 */
export const createProductIssueLine = async (data: MesWmProductIssueLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/product-issue-line/create', data })
}

/** 更新领料出库单行 */
export const updateProductIssueLine = async (data: MesWmProductIssueLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/product-issue-line/update', data })
}

/** 删除领料出库单行 */
export const deleteProductIssueLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/product-issue-line/delete?id=' + id })
}
