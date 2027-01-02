import type { SurveyOcrConfig, SurveyQuestion } from '@/api/survey/types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'

export const SURVEY_OCR_TYPES: string[] = [
  SurveyQuestionTypeEnum.UPLOAD,
  SurveyQuestionTypeEnum.INPUT_TEXT,
  SurveyQuestionTypeEnum.INPUT_TEXTAREA
] // 可开启 OCR 识图填表的题型，只用于顶层题目

export const SURVEY_OCR_TARGET_TYPES: string[] = [
  SurveyQuestionTypeEnum.INPUT_TEXT,
  SurveyQuestionTypeEnum.INPUT_TEXTAREA,
  SurveyQuestionTypeEnum.INPUT_ID_CARD,
  SurveyQuestionTypeEnum.INPUT_NUMBER,
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.SELECT_RADIO,
  SurveyQuestionTypeEnum.DATE
] // 可作为 OCR 字段回填目标的题型

/** 获取题目已启用的 OCR 识图填表配置，没有启用时返回 undefined */
export function getOcrConfig(question: SurveyQuestion): SurveyOcrConfig | undefined {
  const config: SurveyOcrConfig | undefined = question.props?.ocr
  return config?.enabled === true && SURVEY_OCR_TYPES.includes(question.type) ? config : undefined
}

/** 是否有题目启用了 OCR 识图填表 */
export function hasOcrQuestion(questions?: SurveyQuestion[]): boolean {
  return !!questions?.some((question) => getOcrConfig(question))
}
