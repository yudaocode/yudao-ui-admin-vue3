import request from '@/config/axios'

/** 考试首页 Response VO；没有考试查询权限时，只返回待阅卷相关的数据 */
export interface ExamHomeRespVO {
  markingCount: number // 待阅卷的答卷数
  markingQueryAll: boolean // 待阅卷是否统计全部；否则只统计本人负责的考试
  markingExams: ExamHomeMarkingExam[] // 待阅卷的考试列表，最多 5 场
  ongoingExamCount?: number // 进行中的考试数
  answeringCount?: number // 正在答题的答卷数
  questionCount?: number // 启用题库中，启用的试题数
  bankCount?: number // 启用的题库数
  monthCertificateCount?: number // 本月颁发的证书数，不包含已吊销
  expiringCertificateCount?: number // 30 天内到期的证书数
  trends?: ExamHomeTrend[] // 近 30 天的趋势
  ongoingExams?: ExamHomeOngoingExam[] // 进行中的考试列表，最多 5 场
  hotExams?: ExamHomeHotExam[] // 热门考试列表，最多 5 场
  hotBanks?: ExamHomeHotBank[] // 热门题库列表，最多 5 个
}

/** 考试首页趋势 */
export interface ExamHomeTrend {
  date: string // 日期，格式为 yyyy-MM-dd
  submitCount: number // 参考人次，按交卷时间统计
  finishedCount: number // 已出分的人次
  passRate?: number // 及格率，单位：%；当天没有出分时为空，和 0% 区分
}

/** 考试首页进行中的考试 */
export interface ExamHomeOngoingExam {
  id: number // 考试编号
  name: string // 考试名称
  endTime: Date // 截止时间
  candidateCount: number // 应考人数
  answeringCount: number // 正在答题的答卷数
  submittedCount: number // 已交卷的答卷数
}

/** 考试首页待阅卷的考试 */
export interface ExamHomeMarkingExam {
  id: number // 考试编号
  name: string // 考试名称
  markingCount: number // 待阅卷的答卷数
  firstSubmitTime: Date // 最早的交卷时间
}

/** 考试首页热门考试 */
export interface ExamHomeHotExam {
  id: number // 考试编号
  name: string // 考试名称
  attemptUserCount: number // 参考人数
  favoriteCount: number // 收藏人数
}

/** 考试首页热门题库 */
export interface ExamHomeHotBank {
  id: number // 题库编号
  name: string // 题库名称
  practiceUserCount: number // 刷题人数
  favoriteCount: number // 收藏人数
}

/** 查询考试首页汇总 */
export const getHomeSummary = async () => {
  return await request.get<ExamHomeRespVO>({ url: '/exam/home/get-summary' })
}
