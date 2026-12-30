import type {
  LmsPlanDiscussionCreateReqVO,
  LmsPlanDiscussionMemberRespVO,
  LmsPlanDiscussionPageReqVO,
  LmsPlanDiscussionRespVO
} from '@/api/lms/plan/discussion'
import type { LmsPlanNoticePageReqVO, LmsPlanNoticeRespVO } from '@/api/lms/plan/notice'

import request from '@/config/axios'

/** LMS 我的计划分页 Request VO */
export interface LmsPortalPlanPageReqVO extends PageParam {
  status?: number // 学员状态，参见 LmsPlanUserStatusEnum 枚举
}

/** LMS 我的计划 Response VO */
export interface LmsPortalPlanRespVO {
  planId: number // 计划编号
  name: string // 计划名称
  coverUrl?: string // 封面地址
  description?: string // 简介
  notice?: string // 班务公告
  noticeTime?: Date // 班务公告发布时间
  trainMode: number // 培训方式，参见 LmsPlanTrainModeEnum 枚举
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  planStatus: number // 计划状态，参见 LmsPlanStatusEnum 枚举
  status: number // 学员状态，参见 LmsPlanUserStatusEnum 枚举
  source: number // 入班来源，参见 LmsPlanUserSourceEnum 枚举
  progress: number // 必修进度，单位：%
  finishTime?: Date // 结业时间
  courses: {
    courseId: number // 课程编号
    courseName?: string // 课程名称
    required: boolean // 是否必修
    enrollmentId?: number // 选课编号
    status?: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
    progress?: number // 学习进度，单位：%
  }[] // 课程清单
  schedules: {
    id: number // 排课编号
    title: string // 日程标题
    type: number // 排课类型，参见 LmsPlanScheduleTypeEnum 枚举
    required: boolean // 是否必到场次
    startTime: Date // 开始时间
    endTime: Date // 结束时间
    lecturerName?: string // 讲师姓名
    location?: string // 线下地点
    joinUrl?: string // 参会链接
    replayUrl?: string // 回放地址
    status: number // 排课状态，参见 LmsPlanScheduleStatusEnum 枚举
    attendanceStatus?: number // 本人考勤状态，参见 LmsAttendanceStatusEnum 枚举，为空表示未签到
    signInOpen: boolean // 当前是否允许签到
  }[] // 排课清单
}

/** LMS 学员签到 Request VO */
export interface LmsPortalSignInReqVO {
  scheduleId: number // 排课编号
  code: string // 6 位数字口令，扫码时由二维码带出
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

/** 查询本班历史公告分页 */
export const getPortalPlanNoticePage = async (params: LmsPlanNoticePageReqVO) => {
  return await request.get<PageResult<LmsPlanNoticeRespVO>>({
    url: '/lms/portal/plan/notice-page',
    params
  })
}

/** 查询本班讨论主题分页 */
export const getPortalPlanDiscussionPage = async (params: LmsPlanDiscussionPageReqVO) => {
  return await request.get<PageResult<LmsPlanDiscussionRespVO>>({
    url: '/lms/portal/plan/discussion-page',
    params
  })
}

/** 查询本班讨论主题的回复列表 */
export const getPortalPlanDiscussionReplyList = async (topicId: number) => {
  return await request.get<LmsPlanDiscussionRespVO[]>({
    url: '/lms/portal/plan/discussion-reply-list',
    params: { topicId }
  })
}

/** 查询本班可提及的成员列表 */
export const getPortalPlanDiscussionMemberList = async (planId: number) => {
  return await request.get<LmsPlanDiscussionMemberRespVO[]>({
    url: '/lms/portal/plan/discussion-member-list',
    params: { planId }
  })
}

/** 发布本班讨论主题或回复 */
export const createPortalPlanDiscussion = async (data: LmsPlanDiscussionCreateReqVO) => {
  return await request.post<number>({ url: '/lms/portal/plan/create-discussion', data })
}

/** 删除本人发布的讨论主题或回复 */
export const deletePortalPlanDiscussion = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/portal/plan/delete-discussion?id=' + id })
}
