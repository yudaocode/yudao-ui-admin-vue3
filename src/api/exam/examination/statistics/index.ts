import type {
  ExamQuestionMediaConfig,
  ExamQuestionOption,
  ExamQuestionStandardAnswer
} from '@/api/exam/question'

import request from '@/config/axios'

/** 考情统计 Response VO */
export interface ExamStatisticsRespVO {
  overview: ExamStatisticsOverviewRespVO // 总体统计
  scoreRanges: ExamStatisticsScoreRangeRespVO[] // 得分率分段列表
  depts: ExamStatisticsDeptRespVO[] // 部门统计列表，按考生当前的部门统计
  questions: ExamStatisticsQuestionRespVO[] // 单题统计列表
}

/** 单题选项分布 Response VO */
export interface ExamQuestionOptionStatRespVO {
  questionId: number // 试题编号
  questionType: number // 题型，参见 ExamQuestionTypeEnum 枚举
  stem: string // 题干
  mediaConfig?: ExamQuestionMediaConfig // 多媒体配置
  options?: ExamQuestionOption[] // 选项列表
  standardAnswer?: ExamQuestionStandardAnswer // 当前的标准答案，已叠加勘误
  answerCount: number // 已出分的作答数
  emptyCount: number // 未作答数
  optionCounts: Record<string, number> // 选项标识与选择人数的映射；填空、简答题为空
}

/** 考试成绩排名 Response VO */
export interface ExamRankRespVO {
  totalCount: number // 参与排名总人数，只包含已出分、非违纪的考生
  myRank?: number // 当前考生的名次；管理端查询或未上榜时为空
  myScore?: number // 当前考生的最终成绩；管理端查询或未上榜时为空
  myDurationSeconds?: number // 当前考生的有效答卷用时，单位：秒；管理端查询或未上榜时为空
  list: ExamRankItemRespVO[] // 排名列表，按名次正序
}

/** 总体统计 */
export interface ExamStatisticsOverviewRespVO {
  candidateCount: number // 应考人数
  attendCount: number // 实考人数
  absentCount: number // 缺考人数
  passCount: number // 及格人数
  failCount: number // 不及格人数
  violationCount: number // 违纪人数
  passRate?: number // 及格率，单位：%；没有出分的考生时为空
  avgScore?: number // 平均分，不包含违纪
  maxScore?: number // 最高分
  minScore?: number // 最低分
}

/** 得分率分段 */
export interface ExamStatisticsScoreRangeRespVO {
  name: string // 分段名称
  count: number // 人数
}

/** 部门统计 */
export interface ExamStatisticsDeptRespVO {
  deptId?: number // 部门编号
  deptName?: string // 部门名称
  candidateCount: number // 应考人数
  attendCount: number // 实考人数
  passCount: number // 及格人数
  passRate?: number // 及格率，单位：%
  avgScore?: number // 平均分
}

/** 单题统计 */
export interface ExamStatisticsQuestionRespVO {
  questionId: number // 试题编号
  questionType: number // 题型，参见 ExamQuestionTypeEnum 枚举
  stemText?: string // 题干的纯文本摘要
  answerCount: number // 已出分的作答数
  rightCount: number // 满分的作答数
  rightRate?: number // 正确率，单位：%
  scoreRate?: number // 得分率，单位：%
  corrected: boolean // 是否已勘误
}

/** 成绩排名 */
export interface ExamRankItemRespVO {
  rank: number // 名次，从 1 开始；成绩与用时都相同时并列
  userId: number // 考生用户编号
  nickname?: string // 考生姓名
  deptName?: string // 考生部门名称
  score: number // 最终成绩
  passStatus: number // 考核结果，参见 ExamPassStatusEnum 枚举
  durationSeconds?: number // 作答用时，单位：秒
  submitTime?: Date // 交卷时间
  self?: boolean // 是否为当前登录用户；管理端查询时为空
}

/** 查询考情统计汇总 */
export const getStatisticsSummary = async (examinationId: number) => {
  return await request.get<ExamStatisticsRespVO>({
    url: '/exam/statistics/get-summary?examinationId=' + examinationId
  })
}

/** 查询单题的选项分布 */
export const getQuestionOptionStat = async (examinationId: number, questionId: number) => {
  return await request.get<ExamQuestionOptionStatRespVO>({
    url: '/exam/statistics/get-question-option-stat',
    params: { examinationId, questionId }
  })
}

/** 查询考试的成绩排名 */
export const getRankList = async (examinationId: number) => {
  return await request.get<ExamRankRespVO>({
    url: '/exam/statistics/get-rank-list?examinationId=' + examinationId
  })
}
