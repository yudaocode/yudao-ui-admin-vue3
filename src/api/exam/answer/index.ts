import type { ExamAnswerDetailRespVO } from '@/api/exam/mark'

import request from '@/config/axios'

/** 查询答卷详情 */
export const getAnswerDetail = async (id: number) => {
  return await request.get<ExamAnswerDetailRespVO>({ url: '/exam/answer/get-detail?id=' + id })
}
