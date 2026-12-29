import request from '@/config/axios'

/** LMS 排课新增/修改 Request VO */
export interface LmsPlanScheduleSaveReqVO {
  id?: number // 排课编号
  planId: number // 计划编号
  courseId?: number // 关联课程编号，0 表示无
  title: string // 日程标题
  type: number // 排课类型，参见 LmsPlanScheduleTypeEnum 枚举
  required: boolean // 是否必到场次
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  lecturerId?: number // 讲师编号，0 表示无
  location?: string // 线下地点
  livePlatform?: string // 直播平台，字典 lms_live_platform，为空表示无
  joinUrl?: string // 参会链接
  signInStartTime?: Date // 签到开放时间，为空时使用开始前 30 分钟
  signInEndTime?: Date // 签到关闭时间，为空时使用结束时间
  lateMinutes?: number // 迟到宽限，单位：分钟
}

/** LMS 排课 Response VO */
export interface LmsPlanScheduleRespVO {
  id: number // 排课编号
  planId: number // 计划编号
  courseId?: number // 关联课程编号
  courseName?: string // 关联课程名称
  title: string // 日程标题
  type: number // 排课类型，参见 LmsPlanScheduleTypeEnum 枚举
  required: boolean // 是否必到场次
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  lecturerId?: number // 讲师编号
  lecturerName?: string // 讲师姓名
  location?: string // 线下地点
  livePlatform?: string // 直播平台，字典 lms_live_platform
  joinUrl?: string // 参会链接
  replayUrl?: string // 回放地址
  signInStartTime?: Date // 签到开放时间
  signInEndTime?: Date // 签到关闭时间
  lateMinutes?: number // 迟到宽限，单位：分钟
  status: number // 排课状态，参见 LmsPlanScheduleStatusEnum 枚举
}

/** 查询排课列表 */
export const getPlanScheduleList = async (planId: number) => {
  return await request.get<LmsPlanScheduleRespVO[]>({
    url: '/lms/plan-schedule/list?planId=' + planId
  })
}

/** 查询排课 */
export const getPlanSchedule = async (id: number) => {
  return await request.get<LmsPlanScheduleRespVO | null>({
    url: '/lms/plan-schedule/get',
    params: { id }
  })
}

/** 新增排课 */
export const createPlanSchedule = async (data: LmsPlanScheduleSaveReqVO) => {
  return await request.post<number>({ url: '/lms/plan-schedule/create', data })
}

/** 更新排课 */
export const updatePlanSchedule = async (data: LmsPlanScheduleSaveReqVO) => {
  return await request.put<boolean>({ url: '/lms/plan-schedule/update', data })
}

/** 取消排课 */
export const cancelPlanSchedule = async (id: number) => {
  return await request.put<boolean>({ url: '/lms/plan-schedule/cancel', params: { id } })
}

/** 删除排课 */
export const deletePlanSchedule = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/plan-schedule/delete?id=' + id })
}
