import request from '@/config/axios'

/** LMS 学习首页课程 VO */
export interface LmsPortalHomeCourseVO {
  enrollmentId: number // 选课编号
  courseId: number // 课程编号
  courseName?: string // 课程名称
  coverUrl?: string // 封面图地址
  planId: number // 计划编号，0 表示自主选课
  planName?: string // 计划名称
  status: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
  progress: number // 学习进度，单位：%
  finishedLessonCount: number // 完成课时数
  lessonCount?: number // 课时总数
  lastLessonId?: number // 最近学习课时编号
  lastLessonName?: string // 最近学习课时名称
  lastStudyTime?: Date // 最近学习时间
}

/** LMS 学习首页近期排课 VO，仅包含正常状态的排课 */
export interface LmsPortalHomeScheduleVO {
  scheduleId: number // 排课编号
  planId: number // 计划编号
  planName?: string // 计划名称
  title: string // 日程标题
  type: number // 排课类型，参见 LmsPlanScheduleTypeEnum 枚举
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  location?: string // 线下地点
  liveUrl?: string // 直播链接
  attendanceStatus?: number // 本人考勤状态，参见 LmsAttendanceStatusEnum 枚举，为空表示未签到
  signInOpen: boolean // 当前是否允许签到
}

/** LMS 学习首页每日活跃 VO */
export interface LmsPortalHomeActivityVO {
  date: string // 日期，格式 yyyy-MM-dd
  count: number // 当日学习的课时数
}

/** LMS 学习首页汇总 Response VO */
export interface LmsPortalHomeSummaryRespVO {
  learningCourseCount: number // 在学课程数
  finishedCourseCount: number // 已完课程数
  totalEffectiveDuration: number // 累计有效学习时长，单位：秒
  yearCredit: number // 本年获得学分
  certificateCount: number // 有效证书数
  streakDays: number // 连续学习天数
  resumeCourse?: LmsPortalHomeCourseVO // 一键续学的课程，没有未完课课程时为空
  learningCourses: LmsPortalHomeCourseVO[] // 进行中的课程
  upcomingSchedules: LmsPortalHomeScheduleVO[] // 14 天内的排课
  activityHeatmap: LmsPortalHomeActivityVO[] // 近 90 天每日活跃，没有学习的日期不返回
}

/** 查询学习首页汇总 */
export const getPortalHomeSummary = async () => {
  return await request.get<LmsPortalHomeSummaryRespVO>({ url: '/lms/portal/home/get-summary' })
}
