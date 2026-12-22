import request from '@/config/axios'

/** 离职申请 Response VO */
export interface OaResignApplyRespVO {
  id?: number // 编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  reason?: string // 申请原因
  handoverUserId?: number // 工作交接人用户编号
  unfinishedWork?: string // 未完成事宜
  hasPendingReimbursement?: boolean // 是否有费用报销未完成
  suggestion?: string // 申请人意见建议
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  creator?: string // 申请人编号
  creatorName?: string // 申请人昵称
  createTime?: Date // 申请时间
  startUserSelectAssignees?: Record<string, number[]> // 发起人自选审批人
}

/** 离职申请新增/修改 Request VO */
export interface OaResignApplySaveReqVO {
  id?: number // 申请编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  reason?: string // 申请原因
  handoverUserId?: number // 工作交接人用户编号
  unfinishedWork?: string // 未完成事宜
  hasPendingReimbursement?: boolean // 是否有费用报销未完成
}

/** 离职申请分页 Request VO */
export interface OaResignApplyPageReqVO extends PageParam {
  title?: string // 标题
  status?: number // 审批状态
}

/** 新增离职申请草稿 */
export const createResignApply = (data: OaResignApplySaveReqVO) => {
  return request.post<number>({ url: '/oa/resign-apply/create', data })
}

/** 查询本人离职申请分页 */
export const getResignApplyPage = (params: OaResignApplyPageReqVO) => {
  return request.get<PageResult<OaResignApplyRespVO>>({ url: '/oa/resign-apply/page', params })
}

/** 查询离职申请详情 */
export const getResignApply = (id: number) => {
  return request.get<OaResignApplyRespVO>({ url: '/oa/resign-apply/get', params: { id } })
}

/** 更新离职申请草稿 */
export const updateResignApply = (data: OaResignApplySaveReqVO) => {
  return request.put<boolean>({ url: '/oa/resign-apply/update', data })
}

/** 提交离职申请 */
export const submitResignApply = (
  id: number,
  startUserSelectAssignees: Record<string, number[]>
) => {
  return request.post<boolean>({
    url: '/oa/resign-apply/submit',
    data: { id, startUserSelectAssignees }
  })
}
