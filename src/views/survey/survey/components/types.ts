import type { SurveyTemplateRespVO } from '@/api/survey/template'

/** 问卷创建方式 */
export type SurveyCreateMode = 'ai' | 'blank' | 'json' | 'template'

/** 打开问卷创建弹窗的参数 */
export interface SurveyCreateOptions {
  groupId?: number // 默认分组编号
  mode?: SurveyCreateMode // 创建方式，默认空白
  template?: SurveyTemplateRespVO // 已选定的模板，仅模板方式使用
}
