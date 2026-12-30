import type {
  ExamQuestionMediaConfig,
  ExamQuestionOption,
  ExamQuestionStandardAnswer,
  ExamScoreRule
} from '@/api/exam/question'

import request from '@/config/axios'

/** 考试中心的刷题题库 Response VO */
export interface ExamPortalPracticeBankRespVO {
  id: number // 题库编号
  name: string // 题库名称
  allDept: boolean // 是否全员开放
  questionCount: number // 启用的试题数
  typeCounts: Record<number, number> // 题型与试题数的映射
  documentCount: number // 启用的参考资料数
  practicedCount: number // 练习过的试题数
  rightRate?: number // 正确率，单位：%；没有刷题时为空
  wrongCount: number // 错题数
  favoriteQuestionCount?: number // 本人收藏的启用试题数
  favorite: boolean // 是否已收藏
  practiceUserCount: number // 刷题人数
  favoriteCount: number // 收藏人数
}

/** 考试中心的题库参考资料 Response VO */
export interface ExamPortalPracticeDocumentRespVO {
  id: number // 资料编号
  title: string // 资料标题
  fileUrl?: string // 附件地址
  fileName?: string // 附件原文件名
  content?: string // 资料正文
  summary?: string // 正文开头的摘要，纯文本
  snippets?: string[] // 正文命中关键词的片段列表，纯文本
}

/** 考试中心的开始刷题 Request VO */
export interface ExamPortalPracticeStartReqVO {
  mode: number // 模式，参见 ExamPracticeModeEnum 枚举
  bankId?: number // 题库编号；错题重练、收藏专项时允许为空，表示全部错题、全部收藏的试题
  restart?: boolean // 顺序练习时，是否从第 1 题重新开始
}

/** 考试中心的开始刷题 Response VO */
export interface ExamPortalPracticeStartRespVO {
  groupUuid: string // 刷题分组 UUID
  bankName?: string // 题库名称；练习全部错题、全部收藏的试题时为空
  questionIds: number[] // 试题编号列表，按练习顺序
  startIndex: number // 开始的位置，从 0 开始
}

/** 考试中心的刷题试题 Response VO；只有背题模式包含答案与解析 */
export interface ExamPortalPracticeQuestionRespVO {
  id: number // 试题编号
  type: number // 题型，参见 ExamQuestionTypeEnum 枚举
  difficulty: number // 难度，参见 ExamQuestionDifficultyEnum 枚举
  stem: string // 题干
  mediaConfig?: ExamQuestionMediaConfig // 多媒体配置
  options?: ExamQuestionOption[] // 选项列表
  blankCount?: number // 填空题的空位数量
  favorite: boolean // 是否已收藏
  standardAnswer?: ExamQuestionStandardAnswer // 标准答案，只在背题模式返回
  scoreRule?: ExamScoreRule // 判分规则，只在背题模式返回
  analysis?: string // 答案解析，只在背题模式返回
}

/** 考试中心的刷题作答 Request VO */
export interface ExamPortalPracticeAnswerReqVO {
  groupUuid: string // 刷题分组 UUID
  mode: number // 模式，参见 ExamPracticeModeEnum 枚举
  questionId: number // 试题编号
  userAnswer?: string[] // 作答：选择、判断为选项标识；填空为每个空的内容；简答的第 1 个元素为正文
}

/** 考试中心的刷题判分 Response VO */
export interface ExamPortalPracticeAnswerRespVO {
  questionId: number // 试题编号
  result: number // 判分结果，参见 ExamAnswerResultEnum 枚举；0 表示需要自评
  userAnswer: string[] // 作答；重复提交时，返回首次的作答
  standardAnswer?: ExamQuestionStandardAnswer // 标准答案；答案不可见时为空
  analysis?: string // 答案解析
  wrong: boolean // 是否在错题本中
  rightStreak: number // 错题重练的连对次数
  wrongRemoveStreak?: number // 错题重练连对多少次后，移出错题
}

/** 考试中心的简答题自评 Request VO */
export interface ExamPortalPracticeSelfJudgeReqVO {
  groupUuid: string // 刷题分组 UUID
  questionId: number // 试题编号
  right: boolean // 是否答对
}

/** 查询对本人开放刷题的题库列表 */
export const getPracticeBankList = async () => {
  return await request.get<ExamPortalPracticeBankRespVO[]>({
    url: '/exam/portal/practice/bank-list'
  })
}

/** 查询题库的参考资料列表 */
export const getPortalPracticeDocumentList = async (bankId: number, keyword?: string) => {
  return await request.get<ExamPortalPracticeDocumentRespVO[]>({
    url: '/exam/portal/practice/document-list',
    params: { bankId, keyword }
  })
}

/** 开始刷题 */
export const startPractice = async (data: ExamPortalPracticeStartReqVO) => {
  return await request.post<ExamPortalPracticeStartRespVO>({
    url: '/exam/portal/practice/start',
    data
  })
}

/** 查询刷题的试题 */
export const getPracticeQuestion = async (questionId: number, mode: number) => {
  return await request.get<ExamPortalPracticeQuestionRespVO>({
    url: '/exam/portal/practice/get-question',
    params: { questionId, mode }
  })
}

/** 刷题作答 */
export const answerPractice = async (data: ExamPortalPracticeAnswerReqVO) => {
  return await request.post<ExamPortalPracticeAnswerRespVO>({
    url: '/exam/portal/practice/answer',
    data
  })
}

/** 简答题自评 */
export const selfJudgePractice = async (data: ExamPortalPracticeSelfJudgeReqVO) => {
  return await request.put<ExamPortalPracticeAnswerRespVO>({
    url: '/exam/portal/practice/self-judge',
    data
  })
}
