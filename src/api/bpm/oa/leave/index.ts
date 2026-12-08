import request from '@/config/axios'

/** 请假申请分页查询 Request VO */
export interface BpmOALeavePageReqVO extends PageParam {
  status?: number // 审批结果
  type?: number // 请假类型
  reason?: string // 原因，模糊匹配
  createTime?: string[] // 申请时间
}

/** 请假申请创建 Request VO */
export interface BpmOALeaveCreateReqVO {
  startTime: string // 请假的开始时间
  endTime: string // 请假的结束时间
  type: number // 请假类型
  reason: string // 原因
  startUserSelectAssignees?: Record<string, number[]> // 发起人自选审批人
}

/** 请假申请更新 Request VO：只传业务编号和修改了的字段，流程信息由后端从请假申请中读取 */
export interface BpmOALeaveUpdateReqVO {
  id: number // 请假表单主键
  type?: number // 请假类型
  startTime?: number // 请假的开始时间
  endTime?: number // 请假的结束时间
  reason?: string // 原因
}

/** 请假申请 Response VO */
export interface BpmOALeaveRespVO {
  id: number // 请假表单主键
  status: number // 审批结果，参见 BpmProcessInstanceStatusEnum 枚举
  type: number // 请假类型
  reason: string // 原因
  processInstanceId: string // 流程编号
  startTime: string // 请假的开始时间
  endTime: string // 请假的结束时间
  createTime: string // 申请时间
}

/** 创建请假申请 */
export const createLeave = async (data: BpmOALeaveCreateReqVO) => {
  return await request.post<number>({ url: '/bpm/oa/leave/create', data: data })
}

/** 更新请假申请：只能在审批中修改，审批结果由流程详情的【通过】处理 */
export const updateLeave = async (data: BpmOALeaveUpdateReqVO) => {
  return await request.put<boolean>({ url: '/bpm/oa/leave/update', data })
}

/** 获得请假申请 */
export const getLeave = async (id: number) => {
  return await request.get<BpmOALeaveRespVO>({ url: '/bpm/oa/leave/get?id=' + id })
}

/** 获得请假申请分页 */
export const getLeavePage = async (params: BpmOALeavePageReqVO) => {
  return await request.get<PageResult<BpmOALeaveRespVO[]>>({ url: '/bpm/oa/leave/page', params })
}
