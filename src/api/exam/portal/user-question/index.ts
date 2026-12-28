import type { ExamQuestionOption, ExamQuestionStandardAnswer } from '@/api/exam/question'

import request from '@/config/axios'

/** 考生端的个人题本分页 Request VO */
export interface ExamUserQuestionPageReqVO extends PageParam {
  wrong?: boolean // 是否错题
  favorite?: boolean // 是否收藏
  bankId?: number // 题库编号
  questionType?: number // 题型，参见 ExamQuestionTypeEnum 枚举
  keyword?: string // 题干关键字
}

/** 考生端的个人题本 Response VO */
export interface ExamUserQuestionRespVO {
  questionId: number // 试题编号
  questionType: number // 题型，参见 ExamQuestionTypeEnum 枚举
  stemText?: string // 题干的纯文本摘要；试题已删除时为空
  bankId: number // 题库编号
  bankName?: string // 题库名称
  wrong: boolean // 是否错题
  wrongCount: number // 累计错误次数
  rightStreak: number // 错题重练的连对次数
  lastWrongTime?: Date // 最近错误时间
  lastWrongSourceType?: number // 最近错误来源，参见 ExamWrongSourceTypeEnum 枚举
  favorite: boolean // 是否收藏
  stem?: string // 题干
  options?: ExamQuestionOption[] // 选项列表
  standardAnswer?: ExamQuestionStandardAnswer // 标准答案
  analysis?: string // 答案解析
}

/** 查询个人题本分页 */
export const getUserQuestionPage = async (params: ExamUserQuestionPageReqVO) => {
  return await request.get<PageResult<ExamUserQuestionRespVO>>({
    url: '/exam/user-question/page',
    params
  })
}

/** 查询个人题本 */
export const getUserQuestion = async (questionId: number) => {
  return await request.get<ExamUserQuestionRespVO>({
    url: '/exam/user-question/get?questionId=' + questionId
  })
}

/** 更新收藏 */
export const updateFavorite = async (questionId: number, favorite: boolean) => {
  return await request.put<boolean>({
    url: '/exam/user-question/update-favorite',
    params: { questionId, favorite }
  })
}

/** 移出错题 */
export const removeWrongQuestion = async (questionId: number) => {
  return await request.put<boolean>({
    url: '/exam/user-question/remove-wrong?questionId=' + questionId
  })
}
