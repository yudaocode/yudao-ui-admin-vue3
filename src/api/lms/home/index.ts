import request from '@/config/axios'

/** LMS 培训首页学员学习时长排行 VO */
export interface LmsHomeTopLearnerVO {
  userId: number // 学员用户编号
  nickname?: string // 学员昵称
  deptName?: string // 部门名称
  effectiveDuration: number // 累计有效学习时长，单位：秒
  finishedCourseCount: number // 已完课程数
  totalCourseCount: number // 选课总数
}

/** LMS 培训首页汇总 Response VO */
export interface LmsHomeSummaryRespVO {
  statTime: Date // 统计时间
  publishedCourseCount: number // 已发布课程数
  runningPlanCount: number // 进行中培训计划数
  planFinishRate?: number // 培训计划结业率百分比，没有参训记录时为空
  effectiveDuration: number // 年度累计有效学习时长，单位：秒
  trends: {
    date: string // 日期
    finishCount: number // 完课人次
    enrollCount: number // 新增选课数
  }[] // 近 30 天趋势
  deptRanks: {
    deptId: number // 部门编号
    deptName?: string // 部门名称
    finishCount: number // 完课人次
    totalCount: number // 选课人次
    finishRate: number // 完课率百分比
  }[] // 部门完课率排行
  hotCourses: {
    courseId: number // 课程编号
    courseName?: string // 课程名称
    enrollCount: number // 选课人次
    finishCount: number // 完课人次
    finishRate: number // 完课率百分比
  }[] // 热门课程
  topLearners: LmsHomeTopLearnerVO[] // 学员有效学习时长 Top10
}

/** 查询培训首页汇总 */
export const getHomeSummary = async () => {
  return await request.get<LmsHomeSummaryRespVO>({ url: '/lms/home/get-summary' })
}
