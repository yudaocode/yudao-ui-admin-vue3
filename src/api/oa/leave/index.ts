import request from '@/config/axios'

/** 请假申请 Response VO */
export interface OaLeaveApplyRespVO {
  id?: number // 编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  type?: number // 请假类型，字典 oa_leave_type
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  days?: number // 天数
  reason?: string // 申请原因
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  fileUrls: string[] // 附件地址列表
  creator?: string // 申请人编号
  creatorName?: string // 申请人昵称
  createTime?: Date // 申请时间
  startUserSelectAssignees?: Record<string, number[]> // 发起人自选审批人
}

/** 请假申请新增/修改 Request VO */
export interface OaLeaveApplySaveReqVO {
  id?: number // 申请编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  type?: number // 请假类型，字典 oa_leave_type
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  reason?: string // 申请原因
  fileUrls: string[] // 附件地址列表
}

/** 请假申请分页 Request VO */
export interface OaLeaveApplyPageReqVO extends PageParam {
  title?: string // 标题
  status?: number // 审批状态
}

/** 新增请假申请草稿 */
export const createLeaveApply = (data: OaLeaveApplySaveReqVO) => {
  return request.post<number>({ url: '/oa/leave-apply/create', data })
}

/** 查询本人请假申请分页 */
export const getLeaveApplyPage = (params: OaLeaveApplyPageReqVO) => {
  return request.get<PageResult<OaLeaveApplyRespVO>>({ url: '/oa/leave-apply/page', params })
}

/** 查询请假申请详情 */
export const getLeaveApply = (id: number) => {
  return request.get<OaLeaveApplyRespVO>({ url: '/oa/leave-apply/get', params: { id } })
}

/** 更新请假申请草稿 */
export const updateLeaveApply = (data: OaLeaveApplySaveReqVO) => {
  return request.put<boolean>({ url: '/oa/leave-apply/update', data })
}

/** 提交请假申请 */
export const submitLeaveApply = (
  id: number,
  startUserSelectAssignees: Record<string, number[]>
) => {
  return request.post<boolean>({
    url: '/oa/leave-apply/submit',
    data: { id, startUserSelectAssignees }
  })
}
