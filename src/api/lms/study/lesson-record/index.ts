import request from '@/config/axios'

/** LMS 课时学习记录分页 Request VO */
export interface LmsLessonRecordPageReqVO extends PageParam {
  courseId?: number // 课程编号
  lessonId?: number // 课时编号
  nickname?: string // 学员昵称，模糊匹配
  deptId?: number // 部门编号，包含子部门
  finished?: boolean // 是否完成
  finishTime?: string[] // 完成时间
}

/** LMS 课时学习明细 Response VO */
export interface LmsLessonRecordRespVO {
  id?: number // 学习记录编号
  enrollmentId?: number // 选课编号
  userId?: number // 学员用户编号
  nickname?: string // 学员昵称
  deptName?: string // 部门名称
  courseId?: number // 课程编号
  courseName?: string // 课程名称
  planId?: number // 计划编号，0 表示自主选课
  planName?: string // 计划名称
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

/** LMS 课时重置学习记录 Request VO */
export interface LmsLessonRecordResetReqVO {
  enrollmentId: number // 选课编号
  lessonId: number // 课时编号
}

/** 查询选课的课时学习明细 */
export const getLessonRecordList = async (enrollmentId: number) => {
  return await request.get<LmsLessonRecordRespVO[]>({
    url: '/lms/lesson-record/list?enrollmentId=' + enrollmentId
  })
}

/** 查询课时学习记录分页，用于按课时反查全员观看明细 */
export const getLessonRecordPage = async (params: LmsLessonRecordPageReqVO) => {
  return await request.get<PageResult<LmsLessonRecordRespVO>>({
    url: '/lms/lesson-record/page',
    params
  })
}

/** 人工核销课时 */
export const verifyLessonRecord = async (data: LmsLessonRecordVerifyReqVO) => {
  return await request.put<boolean>({ url: '/lms/lesson-record/verify', data })
}

/** 重置课时的学习记录，关联作业记录一并清除 */
export const resetLessonRecord = async (data: LmsLessonRecordResetReqVO) => {
  return await request.put<boolean>({ url: '/lms/lesson-record/reset', data })
}
