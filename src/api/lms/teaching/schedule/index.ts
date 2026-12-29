import request from '@/config/axios'

/** LMS 授课安排分页 Request VO */
export interface LmsTeachingSchedulePageReqVO extends PageParam {
  queryAll?: boolean // 是否查看全部，需要对应权限
  title?: string // 日程标题，模糊匹配
  type?: number // 排课类型，参见 LmsPlanScheduleTypeEnum 枚举
  status?: number // 排课状态，参见 LmsPlanScheduleStatusEnum 枚举
  startTime?: string[] // 开始时间
}

/** LMS 授课安排 Response VO */
export interface LmsTeachingScheduleRespVO {
  id: number // 排课编号
  planId: number // 计划编号
  planName?: string // 计划名称
  planStatus?: number // 计划状态，参见 LmsPlanStatusEnum 枚举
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
  status: number // 排课状态，参见 LmsPlanScheduleStatusEnum 枚举
}

/** LMS 签到口令 Response VO */
export interface LmsTeachingSignTokenRespVO {
  scheduleId: number // 排课编号
  code: string // 6 位数字口令
  qrContent: string // 二维码内容，包含排课编号与口令
  expireTime: Date // 过期时间
}

/** LMS 场次考勤分页 Request VO */
export interface LmsTeachingAttendancePageReqVO extends PageParam {
  scheduleId: number // 排课编号
  status?: number // 考勤状态，参见 LmsAttendanceStatusEnum 枚举，0 表示未签到
}

/** LMS 场次考勤 Response VO */
export interface LmsTeachingAttendanceRespVO {
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptName?: string // 部门名称
  planUserStatus: number // 学员状态，参见 LmsPlanUserStatusEnum 枚举
  status?: number // 考勤状态，参见 LmsAttendanceStatusEnum 枚举，为空表示未签到
  signInTime?: Date // 签到时间
  signOutTime?: Date // 签退时间
  duration?: number // 参与时长，单位：秒
  signType?: number // 签到方式，参见 LmsSignTypeEnum 枚举
  remark?: string // 修正说明
}

/** LMS 场次考勤修改 Request VO */
export interface LmsTeachingAttendanceUpdateReqVO {
  scheduleId: number // 排课编号
  userIds: number[] // 学员用户编号列表，支持批量修改
  status: number // 考勤状态，参见 LmsAttendanceStatusEnum 枚举
  remark?: string // 修正说明
}

/** LMS 直播回放地址修改 Request VO */
export interface LmsTeachingReplayUpdateReqVO {
  scheduleId: number // 排课编号
  replayUrl?: string // 回放地址，为空表示清除
}

/** 查询授课安排分页 */
export const getTeachingSchedulePage = async (params: LmsTeachingSchedulePageReqVO) => {
  return await request.get<PageResult<LmsTeachingScheduleRespVO>>({
    url: '/lms/teaching/schedule/page',
    params
  })
}

/** 生成签到口令 */
export const createSignToken = async (scheduleId: number) => {
  return await request.post<LmsTeachingSignTokenRespVO>({
    url: '/lms/teaching/schedule/create-sign-token',
    params: { scheduleId }
  })
}

/** 查询场次考勤分页 */
export const getAttendancePage = async (params: LmsTeachingAttendancePageReqVO) => {
  return await request.get<PageResult<LmsTeachingAttendanceRespVO>>({
    url: '/lms/teaching/schedule/attendance-page',
    params
  })
}

/** 更新考勤 */
export const updateAttendance = async (data: LmsTeachingAttendanceUpdateReqVO) => {
  return await request.put<boolean>({ url: '/lms/teaching/schedule/update-attendance', data })
}

/** 更新直播回放地址 */
export const updateReplay = async (data: LmsTeachingReplayUpdateReqVO) => {
  return await request.put<boolean>({ url: '/lms/teaching/schedule/update-replay', data })
}
