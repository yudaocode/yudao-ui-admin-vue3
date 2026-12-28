import type { ExamQuestionStandardAnswer } from '@/api/exam/question'

import request from '@/config/axios'

/** 试题勘误 Request VO */
export interface ExamCorrectionSaveReqVO {
  examinationId: number // 考试编号
  questionId: number // 试题编号
  fullScore: boolean // 是否全员满分，包含未作答的考生
  standardAnswer?: ExamQuestionStandardAnswer // 修正后的答案，不是全员满分时必填
  reason: string // 勘误原因
}

/** 试题勘误影响 Response VO */
export interface ExamCorrectionResultRespVO {
  totalCount: number // 涉及的已交卷答卷数
  upCount: number // 分数上升的答卷数
  downCount: number // 分数下降的答卷数
  skipCount: number // 已人工定分而跳过的答卷数
  failCount: number // 处理失败的答卷数；可以重新执行，不会重复计分
  answeringCount: number // 答题中的答卷数，交卷时按新答案判分
  certificateUserNames: string[] // 分数变化、且持有生效证书的考生姓名；不会自动吊销证书
  otherExamCount: number // 使用同一试卷的其它考试数，需要分别勘误
}

/** 试题勘误记录 Response VO */
export interface ExamCorrectionRespVO {
  questionId: number // 试题编号
  fullScore: boolean // 是否全员满分
  standardAnswer?: ExamQuestionStandardAnswer // 修正后的答案
  reason: string // 勘误原因
  operatorUserId?: number // 操作人编号
  operatorUserName?: string // 操作人姓名
  time: Date // 勘误时间
}

/** 预览勘误的影响 */
export const previewCorrection = async (data: ExamCorrectionSaveReqVO) => {
  return await request.post<ExamCorrectionResultRespVO>({ url: '/exam/correction/preview', data })
}

/** 执行勘误 */
export const createCorrection = async (data: ExamCorrectionSaveReqVO) => {
  return await request.post<ExamCorrectionResultRespVO>({ url: '/exam/correction/create', data })
}

/** 查询考试的勘误列表 */
export const getCorrectionList = async (examinationId: number) => {
  return await request.get<ExamCorrectionRespVO[]>({
    url: '/exam/correction/list?examinationId=' + examinationId
  })
}
