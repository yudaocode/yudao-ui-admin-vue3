import type { ExamPortalExamRespVO } from '@/api/exam/portal/exam'
import type { ExamPortalPracticeBankRespVO } from '@/api/exam/portal/practice'

import request from '@/config/axios'

/** 考试中心的更新收藏 Request VO */
export interface ExamPortalFavoriteUpdateReqVO {
  bizType: number // 业务类型，参见 ExamFavoriteBizTypeEnum 枚举
  bizId: number // 业务编号，即考试编号或题库编号
  favorite: boolean // 是否收藏
}

/** 更新考试或题库的收藏 */
export const updateFavorite = async (data: ExamPortalFavoriteUpdateReqVO) => {
  return await request.put<boolean>({ url: '/exam/portal/favorite/update', data })
}

/** 查询我收藏的考试列表 */
export const getFavoriteExamList = async () => {
  return await request.get<ExamPortalExamRespVO[]>({ url: '/exam/portal/favorite/exam-list' })
}

/** 查询我收藏的题库列表 */
export const getFavoriteBankList = async () => {
  return await request.get<ExamPortalPracticeBankRespVO[]>({
    url: '/exam/portal/favorite/bank-list'
  })
}
