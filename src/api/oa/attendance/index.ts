import request from '@/config/axios'

// TODO DONE @AI：VO 字段统一补充尾注释，对齐 System User API 风格。
/** OA 考勤 Response VO */
export interface OaAttendanceRespVO {
  id: number // 考勤记录编号
  userId: number // 用户编号
  userName?: string // 用户昵称
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  type: number // 考勤类型
  status: number // 考勤状态
  attendanceTime: Date // 考勤时间
  attendanceIp?: string // 考勤 IP
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** OA 考勤修改 Request VO */
export interface OaAttendanceUpdateReqVO {
  id: number // 考勤记录编号
  status: number // 考勤状态，参见 OaAttendanceStatusEnum 枚举
  remark?: string // 备注
}

/** OA 考勤周报 Response VO */
export interface OaAttendanceWeekReportRespVO {
  userId: number // 用户编号
  userName?: string // 用户昵称
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  dailyAttendances: {
    date: string // 日期
    clockInId?: number // 上班考勤记录编号
    clockInTime?: Date // 上班打卡时间
    clockInStatus?: number // 上班打卡状态
    clockOutId?: number // 下班考勤记录编号
    clockOutTime?: Date // 下班打卡时间
    clockOutStatus?: number // 下班打卡状态
  }[] // 每日考勤列表
}

/** OA 考勤月报 Response VO */
export interface OaAttendanceMonthReportRespVO {
  userId: number // 用户编号
  userName?: string // 用户昵称
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  clockInCount: number // 上班打卡次数
  clockOutCount: number // 下班打卡次数
  normalCount: number // 正常次数
  lateCount: number // 迟到次数
  earlyCount: number // 早退次数
  leaveDays: number // 请假天数
  travelDays: number // 出差天数
  absentDays: number // 旷工天数
}

/** OA 考勤分页 Request VO */
export interface OaAttendancePageReqVO extends PageParam {
  userId?: number // 用户编号
  type?: number // 考勤类型，参见 OaAttendanceTypeEnum 枚举
  status?: number // 考勤状态，参见 OaAttendanceStatusEnum 枚举
  attendanceTime?: string[] // 考勤时间范围
}

/** 查询考勤记录分页 */
export const getAttendancePage = (params: OaAttendancePageReqVO) => {
  return request.get<PageResult<OaAttendanceRespVO>>({ url: '/oa/attendance/page', params })
}

/** 查询我的考勤记录分页 */
export const getMyAttendancePage = (params: OaAttendancePageReqVO) => {
  return request.get<PageResult<OaAttendanceRespVO>>({ url: '/oa/attendance/my-page', params })
}

/** 查询考勤记录详情 */
export const getAttendance = (id: number) => {
  return request.get<OaAttendanceRespVO>({ url: '/oa/attendance/get?id=' + id })
}

/** 查询我的今日考勤记录 */
export const getMyTodayAttendanceList = () => {
  return request.get<OaAttendanceRespVO[]>({ url: '/oa/attendance/my-today-list' })
}

/** 执行当前用户打卡 */
export const clockAttendance = () => {
  return request.post<number>({ url: '/oa/attendance/clock' })
}

/** 更新考勤记录 */
export const updateAttendance = (data: OaAttendanceUpdateReqVO) => {
  return request.put<boolean>({ url: '/oa/attendance/update', data })
}

/** 删除考勤记录 */
export const deleteAttendance = (id: number) => {
  return request.delete<boolean>({ url: '/oa/attendance/delete?id=' + id })
}

/** 查询考勤周报 */
export const getAttendanceWeekReport = (params: {
  startDate: string // 周开始日期
  userId?: number // 用户编号
}) => {
  return request.get<OaAttendanceWeekReportRespVO[]>({ url: '/oa/attendance/week-report', params })
}

/** 查询考勤月报 */
export const getAttendanceMonthReport = (params: {
  year: number // 年份
  month: number // 月份
  userId?: number // 用户编号
}) => {
  return request.get<OaAttendanceMonthReportRespVO[]>({
    url: '/oa/attendance/month-report',
    params
  })
}
