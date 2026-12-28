import request from '@/config/axios'

/** LMS 授课安排分页 Request VO */
export interface LmsTeachingSchedulePageReqVO extends PageParam {
  queryAll?: boolean // 是否查看全部，需要对应权限
  title?: string // 日程标题，模糊匹配
  type?: number // 排课类型，参见 LmsPlanScheduleType 枚举
  status?: number // 排课状态，参见 LmsPlanScheduleStatus 枚举
  startTime?: string[] // 开始时间
}

/** LMS 授课安排 Response VO */
export interface LmsTeachingScheduleRespVO {
  id: number // 排课编号
  planId: number // 计划编号
  planName?: string // 计划名称
  planStatus?: number // 计划状态
  courseId?: number // 关联课程编号
  courseName?: string // 关联课程名称
  title: string // 日程标题
  type: number // 排课类型
  required: boolean // 是否必到场次
  startTime: number // 开始时间
  endTime: number // 结束时间
  lecturerId?: number // 讲师编号
  lecturerName?: string // 讲师姓名
  location?: string // 线下地点
  livePlatform?: string // 直播平台，字典 lms_live_platform
  joinUrl?: string // 参会链接
  replayUrl?: string // 回放地址
  signInStartTime?: number // 签到开放时间
  signInEndTime?: number // 签到关闭时间
  status: number // 排课状态
}

/** LMS 签到令牌 Response VO */
export interface LmsTeachingSignTokenRespVO {
  scheduleId: number // 排课编号
  code: string // 6 位数字口令
  qrContent: string // 二维码内容，包含排课编号与口令
  expireTime: number // 过期时间
}

/** LMS 场次考勤分页 Request VO */
export interface LmsTeachingAttendancePageReqVO extends PageParam {
  scheduleId: number // 排课编号
  status?: number // 考勤状态，0 表示未签到
}

/** LMS 场次考勤 Response VO */
export interface LmsTeachingAttendanceRespVO {
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptName?: string // 部门名称
  planUserStatus: number // 学员状态
  status?: number // 考勤状态，为空表示未签到
  signInTime?: number // 签到时间
  signOutTime?: number // 签退时间
  duration?: number // 参与时长，单位：秒
  signType?: number // 签到方式
  remark?: string // 修正说明
}

/** LMS 场次考勤修改 Request VO */
export interface LmsTeachingAttendanceUpdateReqVO {
  scheduleId: number // 排课编号
  userId: number // 学员用户编号
  status: number // 考勤状态，参见 LmsAttendanceStatus 枚举
  remark?: string // 修正说明
}

/** LMS 直播回放地址修改 Request VO */
export interface LmsTeachingReplayUpdateReqVO {
  scheduleId: number // 排课编号
  replayUrl?: string // 回放地址，为空表示清除
}

/** LMS 直播参会导入 Response VO */
export interface LmsTeachingAttendanceImportRespVO {
  successCount: number // 导入成功的人数
  failureMessages: string[] // 导入失败的原因
}

/** 查询授课安排分页 */
export const getTeachingSchedulePage = async (params: LmsTeachingSchedulePageReqVO) => {
  return await request.get<PageResult<LmsTeachingScheduleRespVO>>({
    url: '/lms/teaching/schedule/page',
    params
  })
}

/** 生成签到令牌，旧令牌立即失效 */
export const getSignToken = async (scheduleId: number) => {
  return await request.get<LmsTeachingSignTokenRespVO>({
    url: '/lms/teaching/schedule/sign-token?scheduleId=' + scheduleId
  })
}

/** 查询场次考勤分页 */
export const getAttendancePage = async (params: LmsTeachingAttendancePageReqVO) => {
  return await request.get<PageResult<LmsTeachingAttendanceRespVO>>({
    url: '/lms/teaching/schedule/attendance-page',
    params
  })
}

/** 修改考勤 */
export const updateAttendance = async (data: LmsTeachingAttendanceUpdateReqVO) => {
  return await request.put<boolean>({ url: '/lms/teaching/schedule/update-attendance', data })
}

/** 导入直播参会名单 */
export const importAttendance = async (scheduleId: number, file: File) => {
  return await request.upload<LmsTeachingAttendanceImportRespVO>({
    url: '/lms/teaching/schedule/import-attendance',
    data: { scheduleId, file }
  })
}

/** 修改直播回放地址 */
export const updateReplay = async (data: LmsTeachingReplayUpdateReqVO) => {
  return await request.put<boolean>({ url: '/lms/teaching/schedule/update-replay', data })
}
