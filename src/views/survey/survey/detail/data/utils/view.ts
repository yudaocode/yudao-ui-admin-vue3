/** 数据页签的视图 */
export type DataView = 'overview' | 'answer' | 'statistics' | 'cross' | 'evaluation'

/** 带到答卷列表的筛选 */
export interface AnswerPreset {
  status?: number // 状态，参见 SurveyAnswerStatusEnum 枚举
  channelCode?: string // 渠道码
  questionKey?: string // 需要展示的题目列
}

/** 单张卡片的指标 */
export interface MetricItem {
  label: string // 名称
  value: string // 展示值
  tip?: string // 说明
  onClick?: () => void // 点击动作，为空表示不可点击
}
