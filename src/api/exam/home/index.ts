import request from '@/config/axios'

/** 考试首页汇总 Response VO；没有权限的指标返回空 */
export interface ExamHomeSummaryRespVO {
  ongoingExamCount?: number // 进行中的考试数
  answeringCount?: number // 正在答题的答卷数
  markingCount?: number // 待阅卷的答卷数
  markingQueryAll?: boolean // 待阅卷是否统计全部；否则只统计本人负责的考试
  questionCount?: number // 启用题库中，启用的试题数
  bankCount?: number // 启用的题库数
  monthCertificateCount?: number // 本月颁发的证书数，不包含已吊销
  expiringCertificateCount?: number // 30 天内到期的证书数
}

/** 考试首页趋势 Response VO */
export interface ExamHomeTrendRespVO {
  date: string // 日期，格式为 yyyy-MM-dd
  submitCount: number // 参考人次，按交卷时间统计
  finishedCount: number // 已出分的人次
  passRate?: number // 及格率，单位：%；当天没有出分时为空，和 0% 区分
}

/** 考试首页待办 Response VO；没有权限的列表返回空 */
export interface ExamHomeTodoRespVO {
  ongoingExams?: {
    id: number // 考试编号
    name: string // 考试名称
    endTime: Date // 截止时间
    candidateCount: number // 应考人数
    answeringCount: number // 正在答题的答卷数
    submittedCount: number // 已交卷的答卷数
  }[] // 进行中的考试列表，最多 5 场
  markingExams?: {
    id: number // 考试编号
    name: string // 考试名称
    markingCount: number // 待阅卷的答卷数
    firstSubmitTime: Date // 最早的交卷时间
  }[] // 待阅卷的考试列表，最多 5 场
}

/** 查询首页汇总 */
export const getHomeSummary = async () => {
  return await request.get<ExamHomeSummaryRespVO>({ url: '/exam/home/get-summary' })
}

/** 查询近 30 天的参考人次与及格率 */
export const getHomeTrend = async () => {
  return await request.get<ExamHomeTrendRespVO[] | null>({ url: '/exam/home/get-trend' })
}

/** 查询首页待办 */
export const getHomeTodo = async () => {
  return await request.get<ExamHomeTodoRespVO>({ url: '/exam/home/get-todo' })
}
