import type { LmsCertificateRespVO } from '@/api/lms/certificate'
import type { LmsCreditRecordRespVO } from '@/api/lms/study/credit-record'

import request from '@/config/axios'

/** LMS 我的课程分页 Request VO */
export interface LmsPortalMyCoursePageReqVO extends PageParam {
  name?: string // 课程名称，模糊匹配
  status?: number // 选课状态，参见 LmsEnrollmentStatus 枚举
  onlyFavorite?: boolean // 是否仅看收藏
}

/** LMS 我的课程 Response VO */
export interface LmsPortalMyCourseRespVO {
  enrollmentId: number // 选课编号
  courseId: number // 课程编号
  courseName?: string // 课程名称
  coverUrl?: string // 封面图地址
  lessonCount?: number // 课时总数
  planId: number // 计划编号，0 表示自主选课
  planName?: string // 计划名称
  status: number // 选课状态
  progress: number // 进度百分比
  finishedLessonCount: number // 完成课时数
  lastLessonId?: number // 最近学习课时编号
  deadline?: number // 截止时间
  lastStudyTime?: number // 最近学习时间
  finishTime?: number // 完成时间
  favorite: boolean // 是否已收藏
}

/** LMS 我的计划分页 Request VO */
export interface LmsPortalPlanPageReqVO extends PageParam {
  status?: number // 学员状态，参见 LmsPlanUserStatus 枚举
}

/** LMS 我的计划 - 课程 */
export interface LmsPortalPlanRespVOCourse {
  courseId: number // 课程编号
  courseName?: string // 课程名称
  required: boolean // 是否必修
  enrollmentId?: number // 选课编号
  status?: number // 选课状态
  progress?: number // 进度百分比
}

/** LMS 我的计划 - 排课 */
export interface LmsPortalPlanRespVOSchedule {
  id: number // 排课编号
  title: string // 日程标题
  type: number // 排课类型
  required: boolean // 是否必到场次
  startTime: number // 开始时间
  endTime: number // 结束时间
  lecturerName?: string // 讲师姓名
  location?: string // 线下地点
  joinUrl?: string // 参会链接
  replayUrl?: string // 回放地址
  status: number // 排课状态
  attendanceStatus?: number // 本人考勤状态，为空表示未签到
  signInOpen: boolean // 当前是否允许签到
}

/** LMS 我的计划 Response VO */
export interface LmsPortalPlanRespVO {
  planId: number // 计划编号
  name: string // 计划名称
  coverUrl?: string // 封面地址
  description?: string // 简介
  notice?: string // 班务公告
  noticeTime?: number // 班务公告发布时间
  trainMode: number // 培训方式
  startTime: number // 开始时间
  endTime: number // 结束时间
  planStatus: number // 计划状态
  status: number // 学员状态
  source: number // 入班来源
  progress: number // 必修进度
  finishTime?: number // 结业时间
  courses: LmsPortalPlanRespVOCourse[] // 课程清单
  schedules: LmsPortalPlanRespVOSchedule[] // 排课清单
}

/** LMS 学员签到 Request VO */
export interface LmsPortalSignInReqVO {
  scheduleId: number // 排课编号
  code: string // 6 位数字口令，扫码时由二维码带出
}

/** LMS 我的年度学分 Response VO */
export interface LmsPortalCreditSummaryRespVO {
  creditYear: number // 归属年度
  totalCredit: number // 年度学分
  records: LmsCreditRecordRespVO[] // 学分流水
}

/** 查询我的课程分页 */
export const getMyCoursePage = async (params: LmsPortalMyCoursePageReqVO) => {
  return await request.get<PageResult<LmsPortalMyCourseRespVO>>({
    url: '/lms/portal/course/page',
    params
  })
}

/** 查询我的计划分页 */
export const getMyPlanPage = async (params: LmsPortalPlanPageReqVO) => {
  return await request.get<PageResult<LmsPortalPlanRespVO>>({
    url: '/lms/portal/plan/page',
    params
  })
}

/** 自助签到 */
export const signIn = async (data: LmsPortalSignInReqVO) => {
  return await request.post<boolean>({ url: '/lms/portal/plan/sign-in', data })
}

/** 查询我的证书分页 */
export const getMyCertificatePage = async (params: PageParam) => {
  return await request.get<PageResult<LmsCertificateRespVO>>({
    url: '/lms/portal/certificate/page',
    params
  })
}

/** 查询我的年度学分与流水 */
export const getMyCreditSummary = async (creditYear?: number) => {
  return await request.get<LmsPortalCreditSummaryRespVO>({
    url: '/lms/portal/credit/get-summary',
    params: { creditYear }
  })
}
