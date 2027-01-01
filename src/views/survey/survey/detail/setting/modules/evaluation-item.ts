import type { SurveyQuestion } from '@/api/survey/types'

import { toPlainText } from '@/utils'
import { SurveyEvaluationModeEnum, SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  isChoiceType,
  isDynamicOption,
  SURVEY_MATRIX_CHOICE_TYPES,
  SURVEY_MATRIX_NUMBER_TYPES,
  SURVEY_NUMBER_TYPES
} from '@/views/survey/components/schema'

export const EVALUATION_MODES: { label: string; tip: string; value: string }[] = [
  {
    value: SurveyEvaluationModeEnum.OPTION_SUM,
    label: '选项分值',
    tip: '累加所选选项的分值，未答得 0 分'
  },
  {
    value: SurveyEvaluationModeEnum.ALL_CORRECT,
    label: '全对得分',
    tip: '所选与正确答案完全一致才得分，少选、多选都得 0 分'
  },
  {
    value: SurveyEvaluationModeEnum.MATRIX_ROW,
    label: '矩阵逐行',
    tip: '每行按所选列计分后求和'
  },
  {
    value: SurveyEvaluationModeEnum.NUMBER_VALUE,
    label: '数值换算',
    tip: '得分为填写的数值乘以系数'
  }
]

/** 获取题目支持的计分方式，不支持计分时返回空数组；动态选项随时变化，不能逐项配分 */
export function getEvaluationModes(question: SurveyQuestion): string[] {
  const { type } = question
  if (isDynamicOption(question)) {
    return []
  }
  if (isChoiceType(type)) {
    return [SurveyEvaluationModeEnum.OPTION_SUM, SurveyEvaluationModeEnum.ALL_CORRECT]
  }
  if (type === SurveyQuestionTypeEnum.FORMULA || SURVEY_NUMBER_TYPES.includes(type)) {
    return [SurveyEvaluationModeEnum.NUMBER_VALUE]
  }
  const matrixTypes = [...SURVEY_MATRIX_CHOICE_TYPES, ...SURVEY_MATRIX_NUMBER_TYPES]
  return matrixTypes.includes(type) ? [SurveyEvaluationModeEnum.MATRIX_ROW] : []
}

/** 获取需要逐项配分的选项或矩阵列，数值类题目返回空数组 */
export function getScoreTargets(question: SurveyQuestion): { key: string; label: string }[] {
  const { cols, options, type } = question
  let list: { key: string; label: string }[] = []
  if (isChoiceType(type)) {
    list = options ?? []
  } else if (SURVEY_MATRIX_CHOICE_TYPES.includes(type)) {
    list = cols ?? []
  }
  return list.map(({ key, label }) => ({ key, label: toPlainText(label) }))
}
