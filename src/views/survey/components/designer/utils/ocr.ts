import type {
  SurveyOcrConfig,
  SurveyOcrMapping,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/types'

import { getQuestionMap, SURVEY_OCR_TARGET_TYPES } from '../../schema'
import { mapList, patchObject } from './question'

/** 只保留符合条件的 OCR 字段映射；全部保留时返回原题目 */
export function filterOcrMappings(
  question: SurveyQuestion,
  predicate: (mapping: SurveyOcrMapping) => boolean
): SurveyQuestion {
  const ocr: SurveyOcrConfig | undefined = question.props?.ocr
  const mappings = ocr?.mappings?.filter(predicate)
  if (!ocr || mappings?.length === ocr.mappings?.length) {
    return question
  }
  return {
    ...question,
    props: { ...question.props, ocr: patchObject(ocr, { mappings }) }
  }
}

/** 去掉目标题已不存在，或切换为不支持回填的题型的 OCR 字段映射 */
export function cleanOcrMappings(schema: SurveySchema): SurveySchema {
  const questionMap = getQuestionMap(schema)
  const isTarget = ({ targetKey }: SurveyOcrMapping) =>
    SURVEY_OCR_TARGET_TYPES.includes(questionMap.get(targetKey)?.type ?? '')
  return patchObject(schema, {
    questions: mapList(schema.questions, (question) => filterOcrMappings(question, isTarget))
  })
}
