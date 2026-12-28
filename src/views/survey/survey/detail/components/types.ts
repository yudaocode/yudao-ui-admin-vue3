import type { SurveySchema } from '@/api/survey/types'

/** 打开问卷预览的参数 */
export interface SurveyPreviewOptions {
  title: string // 问卷标题
  description?: string // 问卷说明
  schema: SurveySchema // 问卷内容
  anonymous?: boolean // 是否匿名
  surveyId?: number // 问卷编号，传入时按配置的名额上限演示
}
