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

/** 试题勘误结果 Response VO */
export interface ExamCorrectionResultRespVO {
  totalCount: number // 重新判分的答卷数
  upCount: number // 分数上升的答卷数
  downCount: number // 分数下降的答卷数
  failCount: number // 处理失败的答卷数；可以重新执行，不会重复计分
}

/** 执行勘误 */
export const createCorrection = async (data: ExamCorrectionSaveReqVO) => {
  return await request.post<ExamCorrectionResultRespVO>({ url: '/exam/correction/create', data })
}
