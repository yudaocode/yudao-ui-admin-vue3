import request from '@/config/axios'

/** LMS 培训首页汇总 - 每日趋势 */
export interface LmsHomeSummaryRespVOTrend {
  date: string // 日期
  finishCount: number // 完课人次
  enrollCount: number // 新增选课数
}

/** LMS 培训首页汇总 - 部门完课率 */
export interface LmsHomeSummaryRespVODeptRank {
  deptId: number // 部门编号
  deptName?: string // 部门名称
  finishCount: number // 完课人次
  totalCount: number // 选课人次
  finishRate: number // 完课率百分比
}

/** LMS 培训首页汇总 - 热门课程 */
export interface LmsHomeSummaryRespVOHotCourse {
  courseId: number // 课程编号
  courseName?: string // 课程名称
  enrollCount: number // 选课人次
  finishCount: number // 完课人次
  finishRate: number // 完课率百分比
}

/** LMS 培训首页汇总 Response VO */
export interface LmsHomeSummaryRespVO {
  statTime: number // 统计时间
  publishedCourseCount: number // 已发布课程数
  newCourseCount: number // 本月新增课程数
  lessonCount: number // 总课时数
  lecturerCount: number // 启用讲师数
  runningPlanCount: number // 进行中培训计划数
  planUserCount: number // 进行中培训计划的参训人次
  planFinishRate?: number // 培训计划结业率百分比，没有参训记录时为空
  effectiveDuration: number // 年度累计有效学习时长，单位：秒
  expiringCertificateCount: number // 30 天内到期证书数
  pendingHomeworkCount: number // 待批改作业数
  pendingQaCount: number // 待回复答疑数
  trends: LmsHomeSummaryRespVOTrend[] // 近 30 天趋势
  deptRanks: LmsHomeSummaryRespVODeptRank[] // 部门完课率排行
  hotCourses: LmsHomeSummaryRespVOHotCourse[] // 热门课程
}

/** 查询培训首页汇总 */
export const getHomeSummary = async () => {
  return await request.get<LmsHomeSummaryRespVO>({ url: '/lms/home/summary' })
}

/** 导出培训运营汇总 */
export const exportHomeReport = async () => {
  return await request.download<Blob>({ url: '/lms/home/export-report' })
}
