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
  requireAcknowledgement?: boolean // 结课是否需要学员确认合规承诺
  requireSignOff?: boolean // 结课是否需要讲师签字核验
  acknowledgeTime?: Date // 学员确认合规承诺的时间
  signOffUserId?: number // 签字核验人用户编号
  signOffUserNickname?: string // 签字核验人昵称
  signOffTime?: Date // 签字核验时间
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

/** LMS 部门学习进度矩阵分页 Request VO */
export interface LmsEnrollmentMatrixPageReqVO extends PageParam {
  deptId?: number // 部门编号，包含子部门
  nickname?: string // 学员昵称，模糊匹配
  courseIds?: number[] // 课程编号数组，为空时展示热门前 10 门已发布课程
}

/** LMS 部门学习进度矩阵课程列 VO */
export interface LmsEnrollmentMatrixCourseVO {
  id: number // 课程编号
  name: string // 课程名称
  lessonCount: number // 课时总数
}

/** LMS 部门学习进度矩阵单元格 VO */
export interface LmsEnrollmentMatrixCellVO {
  enrollmentId: number // 选课编号
  status: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
  progress: number // 学习进度，单位：%
  finishedLessonCount: number // 完成课时数
  lessonCount: number // 课时总数
}

/** LMS 部门学习进度矩阵行 VO */
export interface LmsEnrollmentMatrixRowVO {
  userId: number // 学员用户编号
  nickname: string // 学员昵称
  deptName?: string // 部门名称
  enrolledCourseCount: number // 已选课程数
  finishedCourseCount: number // 已完课程数
  avgProgress: number // 平均进度，单位：%
  courseProgressMap: Record<number, LmsEnrollmentMatrixCellVO> // 课程编号与学习进度的映射，未选课时不存在
}

/** LMS 部门学习进度矩阵 Response VO */
export interface LmsEnrollmentMatrixRespVO {
  courses: LmsEnrollmentMatrixCourseVO[] // 课程列
  list: LmsEnrollmentMatrixRowVO[] // 学员行
  total: number // 学员总数
}

/** LMS 完课转化漏斗 Request VO */
export interface LmsEnrollmentFunnelReqVO {
  courseId?: number // 课程编号
  planId?: number // 计划编号
  deptId?: number // 部门编号，包含子部门
  silentDays?: number // 静默未学阈值，单位：天
}

/** LMS 完课漏斗逐课时流失 VO */
export interface LmsEnrollmentLessonDropoffVO {
  lessonId: number // 课时编号
  lessonName: string // 课时名称
  chapterName?: string // 章节名称
  startedCount: number // 已开始学习人数
  finishedCount: number // 已完成人数
  finishRate: number // 完成率百分比
  dropoffCount: number // 较上一课时的流失人数
}

/** LMS 完课漏斗计划内逐课程完课 VO */
export interface LmsEnrollmentCourseDropoffVO {
  courseId: number // 课程编号
  courseName?: string // 课程名称
  required: boolean // 是否必修
  enrolledCount: number // 有效选课数
  startedCount: number // 已开课人数
  finishedCount: number // 已完课人数
  finishRate: number // 完课率百分比
}

/** LMS 完课转化漏斗 Response VO */
export interface LmsEnrollmentFunnelRespVO {
  enrolledCount: number // 有效选课数
  startedCount: number // 已开课人数
  halfFinishedCount: number // 进度过半人数
  finishedCount: number // 已完课人数
  startRate: number // 开课率百分比
  halfFinishRate: number // 进度过半率百分比
  finishRate: number // 完课转化率百分比
  silentCount: number // 静默未学人数
  overdueCount: number // 已逾期人数
  expiringCount: number // 临期预警人数
  riskCount: number // 风险学员总数
  silentDays: number // 实际使用的静默未学阈值，单位：天
  lessonDropoffs: LmsEnrollmentLessonDropoffVO[] // 逐课时流失分布，选择课程时返回
  courseDropoffs: LmsEnrollmentCourseDropoffVO[] // 计划内逐课程完课分布，选择计划时返回
}

/** LMS 静默与风险学员分页 Request VO */
export interface LmsEnrollmentRiskPageReqVO extends PageParam {
  courseId?: number // 课程编号
  planId?: number // 计划编号
  deptId?: number // 部门编号，包含子部门
  nickname?: string // 学员昵称，模糊匹配
  silentDays?: number // 静默未学阈值，单位：天
  riskType?: number // 风险类型，参见 LmsEnrollmentRiskTypeEnum 枚举，为空表示全部风险
}

/** LMS 静默与风险学员 Response VO */
export interface LmsEnrollmentRiskRespVO {
  id: number // 选课编号
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  courseId: number // 课程编号
  courseName?: string // 课程名称
  planId: number // 计划编号，0 表示自主选课
  planName?: string // 计划名称
  status: number // 选课状态，参见 LmsEnrollmentStatusEnum 枚举
  progress: number // 学习进度，单位：%
  finishedLessonCount: number // 完成课时数
  lessonCount?: number // 课时总数
  effectiveDuration: number // 有效学习时长，单位：秒
  lastStudyTime?: Date // 最近学习时间，为空表示从未学习
  deadline?: Date // 截止时间
  createTime: Date // 选课时间
  inactiveDays: number // 已静默天数
  riskTypes: number[] // 风险类型数组，参见 LmsEnrollmentRiskTypeEnum 枚举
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

/** 查询部门学习进度矩阵分页 */
export const getEnrollmentMatrixPage = async (params: LmsEnrollmentMatrixPageReqVO) => {
  return await request.get<LmsEnrollmentMatrixRespVO>({
    url: '/lms/enrollment/matrix-page',
    params
  })
}

/** 导出部门学习进度矩阵 Excel */
export const exportEnrollmentMatrix = async (params: LmsEnrollmentMatrixPageReqVO) => {
  return await request.download<Blob>({ url: '/lms/enrollment/export-matrix-excel', params })
}

/** 查询完课转化漏斗 */
export const getEnrollmentFunnel = async (params: LmsEnrollmentFunnelReqVO) => {
  return await request.get<LmsEnrollmentFunnelRespVO>({ url: '/lms/enrollment/funnel', params })
}

/** 查询静默与风险学员分页 */
export const getEnrollmentRiskPage = async (params: LmsEnrollmentRiskPageReqVO) => {
  return await request.get<PageResult<LmsEnrollmentRiskRespVO>>({
    url: '/lms/enrollment/risk-page',
    params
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

/** 讲师签字核验通过 */
export const signOffEnrollment = async (id: number) => {
  return await request.put<boolean>({ url: '/lms/enrollment/sign-off', data: { id } })
}

/** 自主选课退课 */
export const withdrawEnrollment = async (id: number) => {
  return await request.put<boolean>({ url: '/lms/enrollment/withdraw', data: { id } })
}

/** 导出学习档案 Excel */
export const exportEnrollment = async (params: LmsEnrollmentPageReqVO) => {
  return await request.download<Blob>({ url: '/lms/enrollment/export-excel', params })
}
