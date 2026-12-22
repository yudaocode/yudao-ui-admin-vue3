import request from '@/config/axios'

/** 转正申请 Response VO */
export interface OaRegularApplyRespVO {
  id?: number // 编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  days?: number // 天数
  experience?: string // 试用期心得
  understanding?: string // 岗位职责理解
  growth?: string // 试用期成长
  deficiency?: string // 目前不足
  improvement?: string // 工作改进
  suggestion?: string // 产品意见建议
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  creator?: string // 申请人编号
  creatorName?: string // 申请人昵称
  createTime?: Date // 申请时间
  startUserSelectAssignees?: Record<string, number[]> // 发起人自选审批人
}

/** 转正申请新增/修改 Request VO */
export interface OaRegularApplySaveReqVO {
  id?: number // 申请编号
  title?: string // 标题
  urgency?: number // 紧急程度，字典 oa_apply_urgency
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  experience?: string // 试用期心得
  understanding?: string // 岗位职责理解
  growth?: string // 试用期成长
  deficiency?: string // 目前不足
  improvement?: string // 工作改进
  suggestion?: string // 产品意见建议
}

/** 转正申请分页 Request VO */
export interface OaRegularApplyPageReqVO extends PageParam {
  title?: string // 标题
  status?: number // 审批状态
}

/** 新增转正申请草稿 */
export const createRegularApply = (data: OaRegularApplySaveReqVO) => {
  return request.post<number>({ url: '/oa/regular-apply/create', data })
}

/** 查询本人转正申请分页 */
export const getRegularApplyPage = (params: OaRegularApplyPageReqVO) => {
  return request.get<PageResult<OaRegularApplyRespVO>>({ url: '/oa/regular-apply/page', params })
}

/** 查询转正申请详情 */
export const getRegularApply = (id: number) => {
  return request.get<OaRegularApplyRespVO>({ url: '/oa/regular-apply/get', params: { id } })
}

/** 更新转正申请草稿 */
export const updateRegularApply = (data: OaRegularApplySaveReqVO) => {
  return request.put<boolean>({ url: '/oa/regular-apply/update', data })
}

/** 提交转正申请 */
export const submitRegularApply = (
  id: number,
  startUserSelectAssignees: Record<string, number[]>
) => {
  return request.post<boolean>({
    url: '/oa/regular-apply/submit',
    data: { id, startUserSelectAssignees }
  })
}
