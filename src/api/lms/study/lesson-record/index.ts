import request from '@/config/axios'

/** LMS 课时学习明细 Response VO */
export interface LmsLessonRecordRespVO {
  lessonId: number // 课时编号
  lessonName: string // 课时名称
  type: number // 课时类型，参见 LmsLessonTypeEnum 枚举
  duration: number // 课时时长，单位：秒
  effectiveDuration: number // 有效学习时长，单位：秒
  maxWatchedPosition: number // 最远观看位置，单位：秒
  lastPosition: number // 续播位置，单位：秒
  progress: number // 学习进度，单位：%
  finished: boolean // 是否完成
  finishTime?: Date // 完成时间
  lastHeartbeatTime?: Date // 最近有效心跳时间
  verifyUserId?: number // 核销人用户编号
  verifyUserNickname?: string // 核销人昵称
  verifyTime?: Date // 核销时间
  verifyReason?: string // 核销原因
}

/** LMS 课时人工核销 Request VO */
export interface LmsLessonRecordVerifyReqVO {
  enrollmentId: number // 选课编号
  lessonId: number // 课时编号
  reason: string // 核销原因
}

/** 查询选课的课时学习明细 */
export const getLessonRecordList = async (enrollmentId: number) => {
  return await request.get<LmsLessonRecordRespVO[]>({
    url: '/lms/lesson-record/list?enrollmentId=' + enrollmentId
  })
}

/** 人工核销课时 */
export const verifyLessonRecord = async (data: LmsLessonRecordVerifyReqVO) => {
  return await request.put<boolean>({ url: '/lms/lesson-record/verify', data })
}
