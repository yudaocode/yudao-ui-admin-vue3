import request from '@/config/axios'

/** MES 生产退料单分页 Request VO */
export interface MesWmReturnIssuePageReqVO extends PageParam {
  code?: string // 退料单编号
  name?: string // 退料单名称
  workstationId?: number // 工作站 ID
  workOrderId?: number // 生产工单 ID
  type?: number // 退料类型
}

/** MES 生产退料单新增/修改 Request VO */
export interface MesWmReturnIssueSaveReqVO {
  id?: number // 编号
  code: string // 退料单编号
  name: string // 退料单名称
  workOrderId: number // 生产工单 ID
  workstationId?: number // 工作站 ID
  type: number // 退料类型
  returnDate?: Date // 退料日期
  remark?: string // 备注
}

/** MES 生产退料单 Response VO */
export interface MesWmReturnIssueRespVO {
  id: number // 编号
  code: string // 退料单编号
  name: string // 退料单名称
  workOrderId: number // 生产工单 ID
  workOrderCode: string // 生产工单编号
  workstationId: number // 工作站 ID
  workstationName?: string // 工作站名称
  type?: number // 退料类型
  returnDate?: Date // 退料日期
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询生产退料单分页 */
export const getReturnIssuePage = async (params: MesWmReturnIssuePageReqVO) => {
  return await request.get<PageResult<MesWmReturnIssueRespVO>>({
    url: '/mes/wm/return-issue/page',
    params
  })
}

/** 查询生产退料单 */
export const getReturnIssue = async (id: number) => {
  return await request.get<MesWmReturnIssueRespVO | null>({
    url: '/mes/wm/return-issue/get?id=' + id
  })
}

/** 新增生产退料单 */
export const createReturnIssue = async (data: MesWmReturnIssueSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/return-issue/create', data })
}

/** 更新生产退料单 */
export const updateReturnIssue = async (data: MesWmReturnIssueSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/return-issue/update', data })
}

/** 删除生产退料单 */
export const deleteReturnIssue = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/return-issue/delete?id=' + id })
}

/** 提交生产退料单（草稿 → 待检验/待上架） */
export const submitReturnIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-issue/submit?id=' + id })
}

/** 入库上架 */
export const stockReturnIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-issue/stock?id=' + id })
}

/** 取消生产退料单 */
export const cancelReturnIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-issue/cancel?id=' + id })
}

/** 完成生产退料单 */
export const finishReturnIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/return-issue/finish?id=' + id })
}

/** 导出生产退料单 Excel */
export const exportReturnIssue = async (params: MesWmReturnIssuePageReqVO) => {
  return await request.download({ url: '/mes/wm/return-issue/export-excel', params })
}
