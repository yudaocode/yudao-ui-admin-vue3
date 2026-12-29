/** 打开「存为模板」弹窗的参数 */
export interface SurveyTemplateFromSurveyOptions {
  type: number // 模板类型，参见 SurveyTemplateTypeEnum 枚举
  surveyId?: number // 来源问卷，缺省时在弹窗内选择
  name?: string // 默认名称
}
