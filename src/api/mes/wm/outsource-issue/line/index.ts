import request from '@/config/axios'

/** MES 外协发料单行分页 Request VO */
export interface MesWmOutsourceIssueLinePageReqVO extends PageParam {
  issueId?: number // 发料单ID
}

/** MES 外协发料单行新增/修改 Request VO */
export interface MesWmOutsourceIssueLineSaveReqVO {
  id?: number // 行ID
  issueId: number // 发料单ID
  itemId: number // 物料ID
  quantity: number // 发料数量
  materialStockId?: number // 库存ID
  batchId?: number // 批次ID
  remark?: string // 备注
  batchCode?: string // 批次编码
}

/** MES 外协发料单行 Response VO */
export interface MesWmOutsourceIssueLineRespVO {
  id: number // 行ID
  issueId: number // 发料单ID
  itemId: number // 物料ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity: number // 发料数量
  materialStockId?: number // 库存ID
  batchId?: number // 批次ID
  batchCode?: string // 批次编码
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询外协发料单行分页 */
export const getOutsourceIssueLinePage = async (params: MesWmOutsourceIssueLinePageReqVO) => {
  return await request.get<PageResult<MesWmOutsourceIssueLineRespVO>>({
    url: '/mes/wm/outsource-issue-line/page',
    params
  })
}

/** 查询外协发料单行 */
export const getOutsourceIssueLine = async (id: number) => {
  return await request.get<MesWmOutsourceIssueLineRespVO | null>({
    url: '/mes/wm/outsource-issue-line/get?id=' + id
  })
}

/** 新增外协发料单行 */
export const createOutsourceIssueLine = async (data: MesWmOutsourceIssueLineSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/outsource-issue-line/create', data })
}

/** 更新外协发料单行 */
export const updateOutsourceIssueLine = async (data: MesWmOutsourceIssueLineSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-issue-line/update', data })
}

/** 删除外协发料单行 */
export const deleteOutsourceIssueLine = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/outsource-issue-line/delete?id=' + id })
}
