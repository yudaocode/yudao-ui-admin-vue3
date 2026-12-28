import type { LmsFileRespVO, LmsFileSaveReqVO } from '@/api/lms/file'
import type { LmsHomeworkRespVO } from '@/api/lms/teaching/homework'
import type { LmsCourseQaRespVO } from '@/api/lms/teaching/qa'

import request from '@/config/axios'

/** LMS 课时学习初始化 - 章节 */
export interface LmsPortalLearnRespVOChapter {
  id: number // 章节编号
  name: string // 章节名称
  lessons: LmsPortalLearnRespVOLesson[] // 课时列表
}

/** LMS 课时学习初始化 - 课时 */
export interface LmsPortalLearnRespVOLesson {
  id: number // 课时编号
  name: string // 课时名称
  type: number // 课时类型
  duration?: number // 音视频时长，单位：秒
  progress: number // 学习进度百分比
  finished: boolean // 是否完成
  locked: boolean // 是否未解锁
}

/** LMS 课时学习初始化 Response VO */
export interface LmsPortalLearnRespVO {
  enrollmentId: number // 选课编号
  courseId: number // 课程编号
  courseName: string // 课程名称
  planId: number // 计划编号，0 表示自主选课
  status: number // 选课状态
  progress: number // 进度百分比
  allowDrag: boolean // 是否允许拖动进度
  allowSpeed: boolean // 是否允许倍速播放
  lastLessonId?: number // 最近学习课时编号
  attachments?: LmsFileRespVO[] // 课程附件
  chapters: LmsPortalLearnRespVOChapter[] // 课程大纲
}

/** LMS 学员课时详情 Response VO */
export interface LmsPortalLessonRespVO {
  id: number // 课时编号
  name: string // 课时名称
  type: number // 课时类型
  url?: string // 文件地址或外链地址
  content?: string // 图文正文或作业要求
  duration?: number // 音视频时长，单位：秒
  maxWatchedPosition?: number // 最远观看位置，单位：秒
  lastPosition?: number // 续播位置，单位：秒
  progress: number // 学习进度百分比
  finished: boolean // 是否完成
}

/** LMS 学习心跳 Request VO */
export interface LmsPortalHeartbeatReqVO {
  enrollmentId: number // 选课编号
  lessonId: number // 课时编号
  position: number // 当前播放位置，单位：秒
  watchedSeconds: number // 距离上次上报新增的观看时长，单位：秒
}

/** LMS 学习心跳 Response VO */
export interface LmsPortalHeartbeatRespVO {
  maxWatchedPosition: number // 最远观看位置，单位：秒
  progress: number // 课时学习进度百分比
  finished: boolean // 课时是否完成
  enrollmentProgress: number // 课程进度百分比
  enrollmentStatus: number // 选课状态
}

/** LMS 课时申请完课 Request VO */
export interface LmsPortalLessonCompleteReqVO {
  enrollmentId: number // 选课编号
  lessonId: number // 课时编号
}

/** LMS 学员作业 Response VO */
export interface LmsPortalHomeworkRespVO {
  question?: string // 当前作业要求
  canSubmit: boolean // 是否允许提交
  latest?: LmsHomeworkRespVO // 最新一轮提交，为空表示未提交
  histories: LmsHomeworkRespVO[] // 全部提交轮次，按轮次倒序
}

/** LMS 学员提交作业 Request VO */
export interface LmsPortalHomeworkSubmitReqVO {
  enrollmentId: number // 选课编号
  lessonId: number // 课时编号
  content?: string // 提交正文，与附件至少填写一项
  attachments?: LmsFileSaveReqVO[] // 提交附件
}

/** LMS 学员端答疑分页 Request VO */
export interface LmsPortalQaPageReqVO extends PageParam {
  enrollmentId: number // 选课编号
  lessonId?: number // 课时编号，为空表示全部课时
}

/** LMS 学员提问 Request VO */
export interface LmsPortalQaCreateReqVO {
  enrollmentId: number // 选课编号
  lessonId?: number // 课时编号，0 表示课程级提问
  parentId?: number // 追问的提问编号，0 表示新提问
  content: string // 内容
  picUrls?: string[] // 图片地址列表
}

/** 查询学习信息与大纲 */
export const getLearn = async (enrollmentId: number) => {
  return await request.get<LmsPortalLearnRespVO>({
    url: '/lms/portal/learn/get?id=' + enrollmentId
  })
}

/** 查询课时详情 */
export const getLearnLesson = async (enrollmentId: number, lessonId: number) => {
  return await request.get<LmsPortalLessonRespVO>({
    url: '/lms/portal/learn/get-lesson',
    params: { enrollmentId, lessonId }
  })
}

/** 上报音视频学习进度 */
export const sendHeartbeat = async (data: LmsPortalHeartbeatReqVO) => {
  return await request.post<LmsPortalHeartbeatRespVO>({ url: '/lms/portal/learn/heartbeat', data })
}

/** 申请课时完课 */
export const completeLesson = async (data: LmsPortalLessonCompleteReqVO) => {
  return await request.post<boolean>({ url: '/lms/portal/learn/complete', data })
}

/** 查询课时作业与历史提交 */
export const getMyHomework = async (enrollmentId: number, lessonId: number) => {
  return await request.get<LmsPortalHomeworkRespVO>({
    url: '/lms/portal/homework/get',
    params: { id: lessonId, enrollmentId }
  })
}

/** 提交作业 */
export const submitHomework = async (data: LmsPortalHomeworkSubmitReqVO) => {
  return await request.post<number>({ url: '/lms/portal/homework/submit', data })
}

/** 查询课程答疑分页 */
export const getPortalQaPage = async (params: LmsPortalQaPageReqVO) => {
  return await request.get<PageResult<LmsCourseQaRespVO>>({ url: '/lms/portal/qa/page', params })
}

/** 提问或追问 */
export const createQa = async (data: LmsPortalQaCreateReqVO) => {
  return await request.post<number>({ url: '/lms/portal/qa/create', data })
}

/** 删除本人未被回复的提问 */
export const deleteQa = async (id: number) => {
  return await request.delete<boolean>({ url: '/lms/portal/qa/delete?id=' + id })
}
