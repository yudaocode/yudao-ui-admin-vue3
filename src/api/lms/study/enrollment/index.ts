import request from '@/config/axios'

/** LMS 选课分页 Request VO */
export interface LmsEnrollmentPageReqVO extends PageParam {
  userId?: number // 学员用户编号
  nickname?: string // 学员昵称，模糊匹配
  deptId?: number // 部门编号，包含子部门
  courseId?: number // 课程编号
  planId?: number // 计划编号，0 表示自主选课
  status?: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
  createTime?: string[] // 选课时间
  finishTime?: string[] // 完课时间
}

/** LMS 选课 Response VO */
export interface LmsEnrollmentRespVO {
  id: number // 选课编号
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptId?: number // 选课时部门编号
  deptName?: string // 部门名称
  courseId: number // 课程编号
  courseName?: string // 课程名称
  planId: number // 计划编号
  planName?: string // 计划名称
  status: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
  progress: number // 学习进度，单位：%
  finishedLessonCount: number // 完成课时数
  lessonCount?: number // 课时总数
  effectiveDuration: number // 有效学习时长，单位：秒
  deadline?: Date // 截止时间
  startTime?: Date // 首次学习时间
  lastStudyTime?: Date // 最近学习时间
  finishTime?: Date // 完成时间
  createTime: Date // 选课时间
}

/** LMS 单课程指派学员 Request VO */
export interface LmsEnrollmentAssignReqVO {
  courseId: number // 课程编号
  userIds: number[] // 学员用户编号数组
  deadline?: Date // 学习截止时间，为空表示不限
}

/** LMS 选课修改截止时间 Request VO */
export interface LmsEnrollmentUpdateDeadlineReqVO {
  id: number // 选课编号
  deadline?: Date // 学习截止时间，为空表示取消截止限制
}

/** LMS 选课重置学习记录 Request VO */
export interface LmsEnrollmentResetReqVO {
  ids: number[] // 选课编号数组
}

/** LMS 学员学习总览 Response VO */
export interface LmsEnrollmentUserSummaryRespVO {
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptName?: string // 部门名称
  totalCourseCount: number // 总选课数（不含退课）
  finishedCourseCount: number // 已完课数
  learningCourseCount: number // 学习中数
  totalEffectiveDuration: number // 总有效学习时长，单位：秒
}

/** 查询选课分页 */
export const getEnrollmentPage = async (params: LmsEnrollmentPageReqVO) => {
  return await request.get<PageResult<LmsEnrollmentRespVO>>({ url: '/lms/enrollment/page', params })
}

/** 查询学员学习总览 */
export const getEnrollmentUserSummary = async (userId: number) => {
  return await request.get<LmsEnrollmentUserSummaryRespVO>({
    url: '/lms/enrollment/user-summary',
    params: { userId }
  })
}

/** 单课程批量指派学员，返回新指派人数 */
export const assignCourseUsers = async (data: LmsEnrollmentAssignReqVO) => {
  return await request.post<number>({ url: '/lms/enrollment/assign', data })
}

/** 修改选课的学习截止时间 */
export const updateEnrollmentDeadline = async (data: LmsEnrollmentUpdateDeadlineReqVO) => {
  return await request.put<boolean>({ url: '/lms/enrollment/update-deadline', data })
}

/** 批量重置选课的学习记录，返回重置条数 */
export const resetEnrollments = async (ids: number[]) => {
  const data: LmsEnrollmentResetReqVO = { ids }
  return await request.put<number>({ url: '/lms/enrollment/reset', data })
}

/** 自主选课退课 */
export const withdrawEnrollment = async (id: number) => {
  return await request.put<boolean>({ url: '/lms/enrollment/withdraw', data: { id } })
}

/** 导出学习档案 Excel */
export const exportEnrollment = async (params: LmsEnrollmentPageReqVO) => {
  return await request.download<Blob>({ url: '/lms/enrollment/export-excel', params })
}
