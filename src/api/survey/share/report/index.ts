import type {
  SurveyQuestionStatRespVO,
  SurveyStatisticsEvaluationRespVO,
  SurveyStatisticsOverviewRespVO,
  SurveyStatisticsTrendRespVO
} from '@/api/survey/statistics'

import request from '@/config/axios'

import { SHARE_REQUEST_CONFIG } from '../index'

/** 公开统计报表 Response VO */
export interface SurveyShareReportRespVO {
  code: string // 公开短码
  title: string // 问卷标题
  description?: string // 问卷说明
  anonymous: boolean // 答卷是否按匿名处理
  hasPassword: boolean // 是否需要访问密码
}

/** 公开统计报表数据 Request VO */
export interface SurveyShareReportDataReqVO {
  code: string // 公开短码
  password?: string // 访问密码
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
  return await request.get<SurveyShareReportRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/report/get',
    params: { code }
  })
}

/** 查询公开统计报表数据 */
export const getSurveyShareReportData = async (data: SurveyShareReportDataReqVO) => {
  return await request.post<SurveyShareReportDataRespVO>({
    ...SHARE_REQUEST_CONFIG,
    url: '/survey/share/report/data',
    data
  })
}
