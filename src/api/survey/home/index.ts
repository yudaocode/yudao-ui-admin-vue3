import type { SurveyRespVO } from '@/api/survey/survey'

import request from '@/config/axios'

/** 问卷首页统计 Response VO */
export interface SurveyHomeSummaryRespVO {
  surveyCount: number // 我的问卷数
  collectingCount: number // 收集中的问卷数
  answerCount: number // 累计有效答卷数
  todayAnswerCount: number // 今日新增有效答卷数
}

/** 问卷首页趋势 Response VO */
export interface SurveyHomeTrendRespVO {
  date: string // 日期
  count: number // 有效答卷数
}

/** 查询问卷首页统计 */
export const getSurveyHomeSummary = async () => {
  return await request.get<SurveyHomeSummaryRespVO>({ url: '/survey/home/get-summary' })
}

/**
 * 查询问卷首页趋势
 *
 * @param days 天数，只支持 7 或 30
 */
export const getSurveyHomeTrend = async (days: number) => {
  return await request.get<SurveyHomeTrendRespVO[]>({
    url: '/survey/home/get-trend',
    params: { days }
  })
}

/** 查询最近编辑的问卷列表 */
export const getSurveyHomeRecentList = async (status?: number) => {
  return await request.get<SurveyRespVO[]>({
    url: '/survey/home/recent-list',
    params: { status }
  })
}
