import type { SurveyQuestionType } from '@/api/survey/schema'
import type { SurveyCheckTargetEnum, SurveyQuestionTypeEnum } from '@/utils/constants'

/** 可答题型，共 42 种 */
export type SurveyAnswerableType = Exclude<
  SurveyQuestionType,
  typeof SurveyQuestionTypeEnum.DESCRIPTION | typeof SurveyQuestionTypeEnum.PAGE_BREAK
>

/** 逻辑求值结果 */
export interface SurveyEvaluateResult {
  visibleKeys: string[] // 可见题目 Key，按题序，含版式节点
  options: Record<string, string[]> // 受 show_options 控制的有效选项
  rows: Record<string, string[]> // 受 show_options 控制的有效矩阵行
  finish: 'valid' | 'screen' | null // 提前结束方式
  finishKey: string | null // 触发结束的题目 Key
  formulas: Record<string, string | null> // 可见公式题的计算值，十进制字符串
}

/** 答案错误编码 */
export type SurveyAnswerErrorCode =
  'REQUIRED' | 'FORMAT' | 'LENGTH' | 'RANGE' | 'OPTION' | 'ROW' | 'COUNT' | 'TOTAL' | 'FILE'

/** 答案错误 */
export interface SurveyAnswerError {
  questionKey: string // 题目 Key
  rowKey: string // 矩阵行 Key 或动态行序号
  colKey: string // 矩阵列、填空项、子题 Key
  code: SurveyAnswerErrorCode // 错误编码
  message: string // 带题号与标题的提示
}

/** 测评理论分，分值均为十进制字符串 */
export interface SurveyScoreRange {
  min: string // 总分的理论最低分
  max: string // 总分的理论最高分
  dimensions: { min: string; max: string }[] // 各维度的理论分，与维度配置的下标对应
}

/** 体检结果项 */
export interface SurveyCheckItem {
  code: string // 检查项编码
  level: 'ERROR' | 'WARN' // 级别
  message: string // 提示
  target: (typeof SurveyCheckTargetEnum)[keyof typeof SurveyCheckTargetEnum] // 定位目标
  questionKey?: string // 题目 Key
  ruleId?: string // 规则编号
}

/** 名额槽位 */
export interface SurveySlot {
  questionKey: string // 题目 Key
  type: number // 名额类型，参见 SurveyOptionQuotaTypeEnum 枚举
  itemKey: string // 名额项 Key：选项为选项 Key，矩阵为“行 Key:列 Key”，预约为“yyyyMMdd:HHmm-HHmm”
}
