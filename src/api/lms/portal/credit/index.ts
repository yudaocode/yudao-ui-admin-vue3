import type { LmsCreditRecordRespVO } from '@/api/lms/study/credit-record'

import request from '@/config/axios'

/** LMS 我的年度学分 Response VO */
export interface LmsPortalCreditSummaryRespVO {
  creditYear: number // 归属年度
  totalCredit: number // 年度学分
  records: LmsCreditRecordRespVO[] // 学分流水
}

/** 查询我的年度学分与流水 */
export const getMyCreditSummary = async (creditYear?: number) => {
  return await request.get<LmsPortalCreditSummaryRespVO>({
    url: '/lms/portal/credit/get-summary',
    params: { creditYear }
  })
}
