import type { LmsFileRespVO } from '@/api/lms/file'

import request from '@/config/axios'

/** LMS 课时学习初始化 Response VO */
export interface LmsPortalLearnRespVO {
  enrollmentId: number // 选课编号
  courseId: number // 课程编号
  courseName: string // 课程名称
  planId: number // 计划编号，0 表示自主选课
  status: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
  progress: number // 课程进度，单位：%
  allowDrag: boolean // 是否允许拖动进度
  allowSpeed: boolean // 是否允许倍速播放
  preview: boolean // 是否为学员视角试学
  lastLessonId?: number // 最近学习课时编号
  effectiveDuration?: number // 累计有效学习时长，单位：秒
  finishedLessonCount?: number // 完成课时数
  lessonCount?: number // 课时总数
  credit?: number // 完课奖励学分
  hasCertificate?: boolean // 是否已获得完课证书
  requireAcknowledgement?: boolean // 结课是否需要确认合规承诺
  acknowledgementText?: string // 合规承诺文案，为空时使用默认文案
  acknowledgeTime?: Date // 确认合规承诺的时间，为空表示未确认
  requireSignOff?: boolean // 结课是否需要讲师签字核验
  signOffUserId?: number // 签字核验人用户编号
  signOffUserNickname?: string // 签字核验人昵称
  signOffTime?: Date // 签字核验时间，为空表示未核验
  attachments?: LmsFileRespVO[] // 课程附件
  chapters: {
    id: number // 章节编号
    name: string // 章节名称
    lessons: {
      id: number // 课时编号
      name: string // 课时名称
      type: number // 课时类型，参见 LmsLessonTypeEnum 枚举
      duration?: number // 音视频时长；PDF、图文、外链为最低停留时长，单位：秒
      progress: number // 学习进度，单位：%
      finished: boolean // 是否完成
      locked: boolean // 是否未解锁
    }[] // 课时列表
  }[] // 课程大纲
}

/** LMS 学员课时详情 Response VO */
export interface LmsPortalLessonRespVO {
  id: number // 课时编号
  name: string // 课时名称
  type: number // 课时类型，参见 LmsLessonTypeEnum 枚举
  url?: string // 文件地址或外链地址
  content?: string // 图文正文或作业要求
  duration?: number // 音视频时长；PDF、图文、外链为最低停留时长，0 或为空表示不限制，单位：秒
  maxWatchedPosition?: number // 最远观看位置，单位：秒；PDF 为最远阅读页码
  lastPosition?: number // 续播位置，单位：秒；PDF 为上次阅读页码
  effectiveDuration?: number // 有效学习时长，单位：秒
  progress: number // 学习进度，单位：%
  finished: boolean // 是否完成
}

/** LMS 学习心跳 Request VO */
export interface LmsPortalHeartbeatReqVO {
  enrollmentId: number // 选课编号
  lessonId: number // 课时编号
  position: number // 当前播放位置，单位：秒；PDF 为当前阅读页码
  watchedSeconds: number // 距离上次上报新增的观看或停留时长，单位：秒
}

/** LMS 学习心跳 Response VO */
export interface LmsPortalHeartbeatRespVO {
  maxWatchedPosition: number // 最远观看位置，单位：秒
  progress: number // 课时学习进度，单位：%
  finished: boolean // 课时是否完成
  enrollmentProgress: number // 课程进度，单位：%
  enrollmentStatus: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
}

/** LMS 课时申请完课 Request VO */
export interface LmsPortalLessonCompleteReqVO {
  enrollmentId: number // 选课编号
  lessonId: number // 课时编号
}

/** LMS 课程附件下载记录 Request VO */
export interface LmsPortalAttachmentDownloadReqVO {
  enrollmentId: number // 选课编号
  url: string // 附件地址
}

/** 查询选课的学习信息 */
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

/** 上报学习进度：音视频观看时长，或 PDF、图文、外链的停留时长与 PDF 页码 */
export const sendHeartbeat = async (data: LmsPortalHeartbeatReqVO) => {
  return await request.post<LmsPortalHeartbeatRespVO>({ url: '/lms/portal/learn/heartbeat', data })
}

/** 申请课时完课 */
export const completeLesson = async (data: LmsPortalLessonCompleteReqVO) => {
  return await request.post<boolean>({ url: '/lms/portal/learn/complete', data })
}

/** 确认结课合规承诺 */
export const acknowledgeEnrollment = async (id: number) => {
  return await request.put<boolean>({ url: '/lms/portal/learn/acknowledge', data: { id } })
}

/** 记录课程附件下载，用于审计 */
export const recordAttachmentDownload = async (data: LmsPortalAttachmentDownloadReqVO) => {
  return await request.post<boolean>({ url: '/lms/portal/learn/record-attachment-download', data })
}
