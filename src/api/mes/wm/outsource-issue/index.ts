import request from '@/config/axios'

/** MES 外协发料单分页 Request VO */
export interface MesWmOutsourceIssuePageReqVO extends PageParam {
  code?: string // 发料单编号
  name?: string // 发料单名称
  vendorId?: number // 供应商ID
  workOrderId?: number // 生产工单ID
  issueDate?: string[] // 发料日期
}

/** MES 外协发料单新增/修改 Request VO */
export interface MesWmOutsourceIssueSaveReqVO {
  id?: number // 发料单ID
  code: string // 发料单编号
  name: string // 发料单名称
  vendorId?: number // 供应商ID
  workOrderId: number // 生产工单ID
  issueDate?: string // 发料日期
  remark?: string // 备注
}

/** MES 外协发料单 Response VO */
export interface MesWmOutsourceIssueRespVO {
  id: number // 发料单ID
  code: string // 发料单编号
  name: string // 发料单名称
  vendorId: number // 供应商ID
  vendorCode?: string // 供应商编码
  vendorName?: string // 供应商名称
  workOrderId?: number // 生产工单ID
  workOrderCode?: string // 生产工单编码
  workOrderName?: string // 生产工单名称
  issueDate: string // 发料日期
  status: number // 单据状态
  remark?: string // 备注
  createTime: string // 创建时间
}

/** 查询外协发料单分页 */
export const getOutsourceIssuePage = async (params: MesWmOutsourceIssuePageReqVO) => {
  return await request.get<PageResult<MesWmOutsourceIssueRespVO[]>>({
    url: '/mes/wm/outsource-issue/page',
    params
  })
}

/** 查询外协发料单 */
export const getOutsourceIssue = async (id: number) => {
  return await request.get<MesWmOutsourceIssueRespVO>({
    url: '/mes/wm/outsource-issue/get?id=' + id
  })
}

/** 新增外协发料单 */
export const createOutsourceIssue = async (data: MesWmOutsourceIssueSaveReqVO) => {
  return await request.post<number>({ url: '/mes/wm/outsource-issue/create', data })
}

/** 更新外协发料单 */
export const updateOutsourceIssue = async (data: MesWmOutsourceIssueSaveReqVO) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-issue/update', data })
}

/** 删除外协发料单 */
export const deleteOutsourceIssue = async (id: number) => {
  return await request.delete<boolean>({ url: '/mes/wm/outsource-issue/delete?id=' + id })
}

/** 提交到待拣货 */
export const submitOutsourceIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-issue/submit?id=' + id })
}

/** 执行拣货 */
export const stockOutsourceIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-issue/stock?id=' + id })
}

/** 完成外协发料出库 */
export const finishOutsourceIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-issue/finish?id=' + id })
}

/** 取消外协发料单 */
export const cancelOutsourceIssue = async (id: number) => {
  return await request.put<boolean>({ url: '/mes/wm/outsource-issue/cancel?id=' + id })
}

/** 校验外协发料单数量 */
export const checkOutsourceIssueQuantity = async (id: number) => {
  return await request.get<boolean>({ url: '/mes/wm/outsource-issue/check-quantity?id=' + id })
}

/** 导出外协发料单 Excel */
export const exportOutsourceIssue = async (params: MesWmOutsourceIssuePageReqVO) => {
  return await request.download({ url: '/mes/wm/outsource-issue/export-excel', params })
}
