import request from '@/config/axios'

/** 费用报销 Response VO */
export interface OaReimbursementRespVO {
  id?: number // 编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  reason?: string // 申请原因
  witnessUserId?: number // 证明人用户编号
  customerName?: string // 相关客户
  paymentMethod?: number // 报销方式，字典 oa_reimbursement_payment_method
  invoiceCount?: number // 票据总数
  totalPrice?: number // 报销总金额（元）
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  items?: Item[] // 报销明细
  fileUrls: string[] // 附件地址列表
  creator?: string // 申请人编号
  creatorName?: string // 申请人昵称
  createTime?: Date // 申请时间
  startUserSelectAssignees?: Record<string, number[]> // 发起人自选审批人
}

/** 费用报销新增/修改 Request VO */
export interface OaReimbursementSaveReqVO {
  id?: number // 申请编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  reason?: string // 申请原因
  witnessUserId?: number // 证明人用户编号
  customerName?: string // 相关客户
  paymentMethod?: number // 报销方式，字典 oa_reimbursement_payment_method
  items?: Item[] // 报销明细
  fileUrls: string[] // 附件地址列表
}

export interface Item {
  expenseTime?: Date // 费用发生时间
  expenseType?: number // 费用类型
  description?: string // 费用说明
  invoiceCount?: number // 票据张数
  price?: number // 报销金额
}

/** 费用报销分页 Request VO */
export interface OaReimbursementPageReqVO extends PageParam {
  title?: string // 标题
  status?: number // 审批状态
}

/** 新增费用报销草稿 */
export const createReimbursement = (data: OaReimbursementSaveReqVO) => {
  return request.post<number>({ url: '/oa/reimbursement/create', data })
}

/** 查询本人费用报销分页 */
export const getReimbursementPage = (params: OaReimbursementPageReqVO) => {
  return request.get<PageResult<OaReimbursementRespVO>>({ url: '/oa/reimbursement/page', params })
}

/** 查询费用报销详情 */
export const getReimbursement = (id: number) => {
  return request.get<OaReimbursementRespVO>({ url: '/oa/reimbursement/get', params: { id } })
}

/** 更新费用报销草稿 */
export const updateReimbursement = (data: OaReimbursementSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/reimbursement/update', data })
}

/** 提交费用报销 */
export const submitReimbursement = (
  id: number,
  startUserSelectAssignees: Record<string, number[]>
) => {
  return request.post<boolean>({
    url: '/oa/reimbursement/submit',
    data: { id, startUserSelectAssignees }
  })
}
