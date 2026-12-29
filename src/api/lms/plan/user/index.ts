import request from '@/config/axios'

/** LMS 培训计划学员分页 Request VO */
export interface LmsPlanUserPageReqVO extends PageParam {
  planId: number // 计划编号
  nickname?: string // 学员昵称，模糊匹配
  deptId?: number // 部门编号，包含子部门
  status?: number // 学员状态，参见 LmsPlanUserStatusEnum 枚举
}

/** LMS 培训计划学员 Response VO */
export interface LmsPlanUserRespVO {
  id: number // 编号
  planId: number // 计划编号
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptId?: number // 入班时部门编号
  deptName?: string // 部门名称
  source: number // 来源，参见 LmsPlanUserSourceEnum 枚举
  status: number // 学员状态，参见 LmsPlanUserStatusEnum 枚举
  enrollTime: Date // 最近入班时间
  quitTime?: Date // 退班时间
  quitReason?: string // 退班原因
  lastRemindTime?: Date // 最近催学时间
  progress: number // 必修进度，单位：%
  finishTime?: Date // 结业时间
}

/** LMS 培训计划指派学员 Request VO */
export interface LmsPlanUserAssignReqVO {
  planId: number // 计划编号
  userIds: number[] // 学员用户编号列表
}

/** LMS 培训计划学员退班 Request VO */
export interface LmsPlanUserQuitReqVO {
  id: number // 培训计划学员编号
  reason: string // 退班原因
}

/** LMS 培训计划催学 Request VO */
export interface LmsPlanUserUrgeReqVO {
  planId: number // 计划编号
  userIds?: number[] // 学员用户编号列表，为空时催学全部在训学员
}

/** 查询培训计划学员分页 */
export const getPlanUserPage = async (params: LmsPlanUserPageReqVO) => {
  return await request.get<PageResult<LmsPlanUserRespVO>>({ url: '/lms/plan-user/page', params })
}

/** 指派学员 */
export const assignPlanUser = async (data: LmsPlanUserAssignReqVO) => {
  return await request.post<number>({ url: '/lms/plan-user/assign', data })
}

/** 学员退班 */
export const quitPlanUser = async (data: LmsPlanUserQuitReqVO) => {
  return await request.put<boolean>({ url: '/lms/plan-user/quit', data })
}

/** 站内信催学 */
export const urgePlanUser = async (data: LmsPlanUserUrgeReqVO) => {
  return await request.post<number>({ url: '/lms/plan-user/urge', data })
}
