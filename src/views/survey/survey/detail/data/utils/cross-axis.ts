import type { SurveyOption, SurveyQuestion } from '@/api/survey/types'

import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  isChoiceType,
  SURVEY_MATRIX_CHOICE_TYPES,
  SURVEY_MATRIX_NUMBER_TYPES
} from '@/views/survey/components/schema'

/** 交叉分析的可选变量 */
export interface CrossAxisOption {
  value: string // 标识：题目 Key、题目 Key.行 Key、题目 Key.L 层级或系统变量
  label: string // 名称
  removed: boolean // 题目是否已删除
}

const SCORE_TYPES: string[] = [
  SurveyQuestionTypeEnum.RATE,
  SurveyQuestionTypeEnum.SCALE,
  SurveyQuestionTypeEnum.NPS,
  SurveyQuestionTypeEnum.SLIDER
]
const ROW_TYPES = [...SURVEY_MATRIX_CHOICE_TYPES, ...SURVEY_MATRIX_NUMBER_TYPES]

/** 获取级联层数 */
function getDepth(options?: SurveyOption[]): number {
  return Math.max(0, ...(options ?? []).map((item) => 1 + getDepth(item.children)))
}

/** 获取一道题可以作为变量的部分；填空、日期等取值不固定的题不支持 */
export function getCrossAxisOptions(item: {
  question: SurveyQuestion
  removed: boolean
  title: string
}): CrossAxisOption[] {
  const { question, removed, title } = item
  const { key, type } = question
  if (isChoiceType(type) || SCORE_TYPES.includes(type)) {
    return [{ value: key, label: title, removed }]
  }
  if (type === SurveyQuestionTypeEnum.CASCADER) {
    return Array.from({ length: getDepth(question.options) }, (_, index) => ({
      value: `${key}.L${index + 1}`,
      label: `${title} - 第 ${index + 1} 级`,
      removed
    }))
  }
  if (ROW_TYPES.includes(type)) {
    return (question.rows ?? []).map((row) => ({
      value: `${key}.${row.key}`,
      label: `${title} - ${toPlainText(row.label)}`,
      removed
    }))
  }
  return []
}

/** 获取变量所属的题目 Key，系统变量返回标识本身 */
function getAxisQuestionKey(value: string): string {
  return value.split('.', 1)[0]
}

/**
 * 变量是否不可选：行变量与列变量不能是同一道题，矩阵的不同行、级联的不同层也算同一道题
 *
 * @param value 变量标识
 * @param other 另一个下拉框已选的变量
 */
export function isCrossAxisDisabled(value: string, other?: string): boolean {
  return !!other && getAxisQuestionKey(other) === getAxisQuestionKey(value)
}
