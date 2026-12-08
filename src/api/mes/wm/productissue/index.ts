import request from '@/config/axios'

/** MES 领料出库单分页 Request VO */
export interface MesWmProductIssuePageReqVO extends PageParam {
  code?: string // 领料单编号
  name?: string // 领料单名称
  workstationId?: number // 工作站ID
  workOrderId?: number // 生产工单ID
  taskId?: number // 生产任务ID
  clientId?: number // 客户ID
  status?: number // 状态
  issueDate?: string[] // 领料日期范围
}

/** MES 领料出库单新增/修改 Request VO */
export interface MesWmProductIssueSaveReqVO {
  id?: number // 编号
  code: string // 领料单编号
  name: string // 领料单名称
  workOrderId: number // 生产工单 ID
  workstationId?: number // 工作站 ID
  requiredTime: string // 需求时间
  remark?: string // 备注
}

/** MES 领料出库单 Response VO */
export interface MesWmProductIssueRespVO {
  id: number // 编号
  code: string // 领料单编号
  name: string // 领料单名称
  workOrderId: number // 生产工单 ID
  workOrderCode: string // 生产工单编号
  workstationId?: number // 工作站 ID
  workstationName?: string // 工作站名称
  clientCode?: string // 客户编号
  clientName?: string // 客户名称
  taskId?: number // 生产任务 ID
  issueDate?: Date // 领料日期
  requiredTime: string // 需求时间
  status: number // 状态
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询领料出库单分页 */
export const getProductIssuePage = async (params: MesWmProductIssuePageReqVO) => {
  return await request.get<PageResult<MesWmProductIssueRespVO[]>>({ url: '/mes/wm/product-issue/page', params })
}

/** 查询领料出库单详情 */
export const getProductIssue = async (id: number) => {
  return await request.get<MesWmProductIssueRespVO>({ url: '/mes/wm/product-issue/get?id=' + id })
}

/** 新增领料出库单 */
export const createProductIssue = async (data: MesWmProductIssueSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/product-issue/create', data })
}

/** 修改领料出库单 */
export const updateProductIssue = async (data: MesWmProductIssueSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/product-issue/update', data })
}

/** 删除领料出库单 */
export const deleteProductIssue = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/product-issue/delete?id=' + id })
}

/** 提交领料出库单（进入审批流程） */
export const submitProductIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-issue/submit?id=' + id })
}

/** 执行拣货 */
export const stockProductIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-issue/stock?id=' + id })
}

/** 取消领料出库单 */
export const cancelProductIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-issue/cancel?id=' + id })
}

/** 完成领料出库单（执行出库） */
export const finishProductIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/product-issue/finish?id=' + id })
}

/** 校验领料出库单数量（每行明细数量之和是否等于行领料数量） */
export const checkProductIssueQuantity = async (id: number) => {
  return await request.get<boolean>({ url: '/mes/wm/product-issue/check-quantity?id=' + id })
}

/** 导出领料出库单 Excel */
export const exportProductIssue = async (params: MesWmProductIssuePageReqVO) => {
  return await request.download({ url: '/mes/wm/product-issue/export-excel', params })
}
