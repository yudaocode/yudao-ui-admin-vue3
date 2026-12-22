import request from '@/config/axios'

/** 加班申请 Response VO */
export interface OaOvertimeApplyRespVO {
  id?: number // 编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  type?: number // 加班类型，字典 oa_overtime_type
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  days?: number // 天数
  reason?: string // 申请原因
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  creator?: string // 申请人编号
  creatorName?: string // 申请人昵称
  createTime?: Date // 申请时间
  startUserSelectAssignees?: Record<string, number[]> // 发起人自选审批人
}

/** 加班申请新增/修改 Request VO */
export interface OaOvertimeApplySaveReqVO {
  id?: number // 申请编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  type?: number // 加班类型，字典 oa_overtime_type
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  reason?: string // 申请原因
}

/** 加班申请分页 Request VO */
export interface OaOvertimeApplyPageReqVO extends PageParam {
  title?: string // 标题
  status?: number // 审批状态
}

/** 新增加班申请草稿 */
export const createOvertimeApply = (data: OaOvertimeApplySaveReqVO) => {
  return request.post<number>({ url: '/oa/overtime-apply/create', data })
}

/** 查询本人加班申请分页 */
export const getOvertimeApplyPage = (params: OaOvertimeApplyPageReqVO) => {
  return request.get<PageResult<OaOvertimeApplyRespVO>>({ url: '/oa/overtime-apply/page', params })
}

/** 查询加班申请详情 */
export const getOvertimeApply = (id: number) => {
  return request.get<OaOvertimeApplyRespVO>({ url: '/oa/overtime-apply/get', params: { id } })
}

/** 更新加班申请草稿 */
export const updateOvertimeApply = (data: OaOvertimeApplySaveReqVO) => {
  return request.put<boolean>({ url: '/oa/overtime-apply/update', data })
}

/** 提交加班申请 */
export const submitOvertimeApply = (
  id: number,
  startUserSelectAssignees: Record<string, number[]>
) => {
  return request.post<boolean>({
    url: '/oa/overtime-apply/submit',
    data: { id, startUserSelectAssignees }
  })
}
