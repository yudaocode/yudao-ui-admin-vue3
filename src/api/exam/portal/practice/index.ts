import type { ExamQuestionOption, ExamQuestionStandardAnswer } from '@/api/exam/question'

import request from '@/config/axios'

/** 考生端的刷题统计 Response VO */
export interface ExamPracticeStatRespVO {
  totalCount: number // 累计刷题数
  practiceDays: number // 近 90 天的打卡天数
  continuousDays: number // 连续打卡天数；今天未刷题时，从昨天开始计算
  rightRate?: number // 正确率，单位：%；没有刷题时为空
  days: ExamPracticeStatDayRespVO[] // 近 90 天的每日刷题数，按日期正序
}

/** 考生端的刷题题库 Response VO */
export interface ExamPracticeBankRespVO {
  id: number // 题库编号
  name: string // 题库名称
  allDept: boolean // 是否全员开放
  questionCount: number // 启用的试题数
  typeCounts: Record<number, number> // 题型与试题数的映射
  practicedCount: number // 练习过的试题数
  rightRate?: number // 正确率，单位：%；没有刷题时为空
  wrongCount: number // 错题数
}

/** 考生端的开始刷题 Request VO */
export interface ExamPracticeStartReqVO {
  mode: number // 模式，参见 ExamPracticeModeEnum 枚举
  bankId?: number // 题库编号；错题重练时允许为空，表示全部错题
  restart?: boolean // 顺序练习时，是否从第 1 题重新开始
}

/** 考生端的开始刷题 Response VO */
export interface ExamPracticeStartRespVO {
  groupUuid: string // 刷题分组 UUID
  bankName?: string // 题库名称；练习全部错题时为空
  questionIds: number[] // 试题编号列表，按练习顺序
  startIndex: number // 开始的位置，从 0 开始
}

/** 考生端的刷题试题 Response VO；不包含答案与解析 */
export interface ExamPracticeQuestionRespVO {
  id: number // 试题编号
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  difficulty: number // 难度，参见 ExamQuestionDifficultyEnum 枚举
  stem: string // 题干
  options?: ExamQuestionOption[] // 选项列表
  blankCount?: number // 填空题的空位数量
  favorite: boolean // 是否已收藏
}

/** 考生端的刷题作答 Request VO */
export interface ExamPracticeAnswerReqVO {
  groupUuid: string // 刷题分组 UUID
  mode: number // 模式，参见 ExamPracticeModeEnum 枚举
  questionId: number // 试题编号
  userAnswer?: string[] // 作答：选择、判断为选项标识；填空为每个空的内容；简答的第 1 个元素为正文
  durationSeconds?: number // 用时，单位：秒
}

/** 考生端的刷题判分 Response VO */
export interface ExamPracticeAnswerRespVO {
  questionId: number // 试题编号
  result: number // 判分结果，参见 ExamAnswerResultEnum 枚举；0 表示需要自评
  userAnswer: string[] // 作答；重复提交时，返回首次的作答
  standardAnswer: ExamQuestionStandardAnswer // 标准答案
  analysis?: string // 答案解析
  wrong: boolean // 是否在错题本中
  rightStreak: number // 错题重练的连对次数
}

/** 考生端的简答题自评 Request VO */
export interface ExamPracticeSelfJudgeReqVO {
  groupUuid: string // 刷题分组 UUID
  questionId: number // 试题编号
  right: boolean // 是否答对
}

/** 每日刷题数 */
export interface ExamPracticeStatDayRespVO {
  date: string // 日期，格式为 yyyy-MM-dd
  count: number // 刷题数
}

/** 查询刷题统计 */
export const getPracticeStat = async () => {
  return await request.get<ExamPracticeStatRespVO>({ url: '/exam/practice/get-stat' })
}

/** 查询对本人开放刷题的题库列表 */
export const getPracticeBankList = async () => {
  return await request.get<ExamPracticeBankRespVO[]>({ url: '/exam/practice/bank-list' })
}

/** 开始刷题 */
export const startPractice = async (data: ExamPracticeStartReqVO) => {
  return await request.post<ExamPracticeStartRespVO>({ url: '/exam/practice/start', data })
}

/** 查询刷题的试题 */
export const getPracticeQuestion = async (questionId: number, mode: number) => {
  return await request.get<ExamPracticeQuestionRespVO>({
    url: '/exam/practice/get-question',
    params: { questionId, mode }
  })
}

/** 刷题作答 */
export const answerPractice = async (data: ExamPracticeAnswerReqVO) => {
  return await request.post<ExamPracticeAnswerRespVO>({ url: '/exam/practice/answer', data })
}

/** 简答题自评 */
export const selfJudgePractice = async (data: ExamPracticeSelfJudgeReqVO) => {
  return await request.put<ExamPracticeAnswerRespVO>({ url: '/exam/practice/self-judge', data })
}
