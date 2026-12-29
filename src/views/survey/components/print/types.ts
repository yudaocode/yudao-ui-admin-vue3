import type { SurveyAnswerDetailRespVO } from '@/api/survey/answer'
import type {
  SurveyQuestionStatRespVO,
  SurveyStatisticsEvaluationRespVO,
  SurveyStatisticsOverviewRespVO
} from '@/api/survey/statistics'

/** 逐份打印的模板：报名表、测评报告 */
export type AnswerPrintTemplate = 'registration' | 'evaluation'

/** 统计报告的打印数据 */
export interface StatisticPrintData {
  title: string // 问卷标题
  overview: SurveyStatisticsOverviewRespVO // 概览
  trendTitle: string // 趋势标题，含时间范围
  trend: { name: string; count: number }[] // 回收趋势
  questions: SurveyQuestionStatRespVO[] // 分题统计
  evaluation?: SurveyStatisticsEvaluationRespVO // 测评统计，未启用测评时为空
  hideEmpty?: boolean // 是否隐藏没有人选的选项
}

/** 逐份打印的数据 */
export interface AnswerPrintData {
  title: string // 问卷标题
  template: AnswerPrintTemplate // 模板
  answers: SurveyAnswerDetailRespVO[] // 答卷，每份从新的一页开始
  resolveArea?: (code: string) => string | undefined // 行政码转地区名
}
