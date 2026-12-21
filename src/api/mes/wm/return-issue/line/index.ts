import request from '@/config/axios'

/** MES 生产退料单行分页 Request VO */
export interface MesWmReturnIssueLinePageReqVO extends PageParam {
  issueId?: number // 退料单编号
}

/** MES 生产退料单行 Save Request VO */
export interface MesWmReturnIssueLineSaveReqVO {
  id?: number // 行 ID
  issueId: number // 退料单 ID
  itemId: number // 物料 ID
  quantity: number // 退料数量
  materialStockId?: number // 库存记录 ID
  batchId?: number // 批次 ID
  batchCode?: string // 批次编码
  rqcCheckFlag: boolean // 是否需要质检
  remark?: string // 备注
}

/** MES 生产退料单行 Response VO */
export interface MesWmReturnIssueLineRespVO {
  id: number // 行 ID
  issueId?: number // 退料单 ID
  itemId?: number // 物料 ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  materialStockId?: number // 库存记录 ID
  quantity?: number // 退料数量
  batchId?: number // 批次 ID
  batchCode?: string // 批次编码
  rqcCheckFlag?: boolean // 是否需要质检
  qualityStatus?: number // 质量状态
  rqcId?: number // 退货检验单 ID
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询生产退料单行分页 */
export const getReturnIssueLinePage = async (params: MesWmReturnIssueLinePageReqVO) => {
  return await request.get<PageResult<MesWmReturnIssueLineRespVO>>({
    url: '/mes/wm/return-issue-line/page',
    params
  })
}

/** 查询生产退料单行 */
export const getReturnIssueLine = async (id: number) => {
  return await request.get<MesWmReturnIssueLineRespVO | null>({
    url: '/mes/wm/return-issue-line/get?id=' + id
  })
}

/** 新增生产退料单行 */
export const createReturnIssueLine = async (data: MesWmReturnIssueLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/return-issue-line/create', data })
}

/** 更新生产退料单行 */
export const updateReturnIssueLine = async (data: MesWmReturnIssueLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/return-issue-line/update', data })
}

/** 删除生产退料单行 */
export const deleteReturnIssueLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/return-issue-line/delete?id=' + id })
}
