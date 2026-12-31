import type {
  SurveyQuestionStatRespVO,
  SurveyStatisticsEvaluationRespVO,
  SurveyStatisticsOverviewRespVO,
  SurveyStatisticsTrendRespVO
} from '@/api/survey/statistics'

import type { SurveyShareVerifyRespVO } from '../index'

import { buildShareHeaders, shareRequest } from '../request'

/** 公开统计报表 Response VO */
export interface SurveyShareReportRespVO {
  code: string // 公开短码
  title: string // 问卷标题
  description?: string // 问卷说明
  anonymous: boolean // 答卷是否按匿名处理
  hasPassword: boolean // 是否需要访问密码
}

/** 公开统计报表验证 Request VO */
export interface SurveyShareReportVerifyReqVO {
  code: string // 公开短码
  password?: string // 访问密码，没有设置密码时不传
}

/** 公开统计报表数据 Response VO */
export interface SurveyShareReportDataRespVO {
  title: string // 问卷标题
  description?: string // 问卷说明
  anonymous: boolean // 答卷是否按匿名处理
  answerCount: number // 有效答卷数
  overview: SurveyStatisticsOverviewRespVO // 概览，渠道、设备、地域等分布固定为空数组
  trend: SurveyStatisticsTrendRespVO[] // 近 30 天按日的回收趋势
  questions: SurveyQuestionStatRespVO[] // 分题统计，不含已删除的题目与文本作答内容
  evaluation?: SurveyStatisticsEvaluationRespVO | null // 测评统计，没有启用过测评时为空
}

/** 查询公开统计报表 */
export const getSurveyShareReport = async (code: string) => {
  return await shareRequest.get<SurveyShareReportRespVO>({
    url: '/survey/share/report/get',
    params: { code }
  })
}

/** 验证公开统计报表，返回访问凭证 */
export const verifySurveyShareReport = async (data: SurveyShareReportVerifyReqVO) => {
  return await shareRequest.post<SurveyShareVerifyRespVO>({
    url: '/survey/share/report/verify',
    data
  })
}

/** 查询公开统计报表数据 */
export const getSurveyShareReportData = async (shareToken: string) => {
  return await shareRequest.get<SurveyShareReportDataRespVO>({
    url: '/survey/share/report/data',
    headers: buildShareHeaders(shareToken)
  })
}
