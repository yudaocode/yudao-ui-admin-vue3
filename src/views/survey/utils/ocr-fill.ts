import type {
  SurveyAnswers,
  SurveyOcrConfig,
  SurveyOcrMapping,
  SurveyOcrRecognizeRespVO,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/types'

import { toPlainText } from '@/utils'
import { SurveyOcrSceneOptions, SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  convertSurveyDate,
  findByKey,
  getDateGranularity,
  getOcrConfig,
  getQuestionMap,
  normalizeAnswer
} from '@/views/survey/components/schema'

const TEXT_FIELD = 'text' // 通用文字的字段，没有返回时取识别的全文

/** 一道已回填的题目 */
export interface SurveyOcrFillItem {
  field: string // 识别字段
  questionKey: string // 回填的题目 Key
  text: string // 识别到的内容
}

/** 识别结果的回填情况 */
export interface SurveyOcrFillResult {
  answers: SurveyAnswers // 回填后的答案；没有可回填的内容时为原答案
  items: SurveyOcrFillItem[] // 已回填的题目
}

/** 获取字段映射；文本题没有设置时，场景的主要字段回填到本题 */
function getMappings(question: SurveyQuestion, config: SurveyOcrConfig): SurveyOcrMapping[] {
  if (config.mappings?.length) {
    return config.mappings
  }
  const scene = SurveyOcrSceneOptions.find((item) => item.value === config.scene)
  return scene && question.type !== SurveyQuestionTypeEnum.UPLOAD
    ? [{ field: scene.defaultField, targetKey: question.key }]
    : []
}

/** 统一日期写法，支持 1990年01月01日、1990/1/1、19900101 等；无法识别时返回空串 */
function normalizeOcrDate(text: string): string {
  const match =
    text.match(/(\d{4})\s*[-年/.]\s*(\d{1,2})\s*[-月/.]\s*(\d{1,2})(?!\d)/) ??
    text.match(/(?:^|\D)(\d{4})(\d{2})(\d{2})(?!\d)/)
  return match ? [match[1], match[2].padStart(2, '0'), match[3].padStart(2, '0')].join('-') : ''
}

/** 提取首个数字，去掉千分位；没有数字时返回 undefined */
function extractNumber(text: string): string | undefined {
  return text.replace(/(\d)[,，](?=\d{3})/g, '$1').match(/-?\d+(?:\.\d+)?/)?.[0]
}

/** 查找选项的 Key：证照内容多为问卷的原文，依次匹配原文、当前语言的文案和 Key；没有匹配时返回空串 */
function findOptionKey({ options = [] }: SurveyQuestion, text: string): string {
  const target = toPlainText(text).trim()
  const isMatched = (label: string) => toPlainText(label).trim() === target
  const option =
    options.find((item) => isMatched(item.sourceLabel ?? item.label)) ??
    options.find((item) => isMatched(item.label)) ??
    findByKey(options, target)
  return option?.key ?? ''
}

/** 将识别到的内容转为题目的答案，无法匹配时返回 null */
function convertOcrText(question: SurveyQuestion, text: string): any {
  switch (question.type) {
    case SurveyQuestionTypeEnum.RADIO:
    case SurveyQuestionTypeEnum.SELECT_RADIO:
      return normalizeAnswer(question, { keys: [findOptionKey(question, text)] })
    case SurveyQuestionTypeEnum.DATE:
      return normalizeAnswer(
        question,
        convertSurveyDate(normalizeOcrDate(text), getDateGranularity(question))
      )
    case SurveyQuestionTypeEnum.INPUT_NUMBER:
      return normalizeAnswer(question, extractNumber(text))
    case SurveyQuestionTypeEnum.INPUT_TEXT:
      return normalizeAnswer(question, text.replace(/\s*\n\s*/g, ' '))
    default:
      return normalizeAnswer(question, text)
  }
}

/**
 * 按题目的 OCR 配置，将识别结果回填到答案
 *
 * @param schema 问卷内容
 * @param questionKey 发起识别的题目
 * @param result 识别结果
 * @param answers 当前答案，不会被修改
 * @param isEditable 题目是否可作答，不可作答的题目不回填
 */
export function fillOcrAnswers(
  schema: SurveySchema,
  questionKey: string,
  result: SurveyOcrRecognizeRespVO,
  answers: SurveyAnswers,
  isEditable: (question: SurveyQuestion) => boolean
): SurveyOcrFillResult {
  const questionMap = getQuestionMap(schema)
  const question = questionMap.get(questionKey)
  const config = question && getOcrConfig(question)
  const filled: SurveyAnswers = {}
  const items: SurveyOcrFillItem[] = []
  for (const { field, targetKey } of config ? getMappings(question, config) : []) {
    const target = questionMap.get(targetKey)
    const text = (
      result.fields?.[field] ||
      (field === TEXT_FIELD ? result.rawText : '') ||
      ''
    ).trim()
    if (!target || !text || !isEditable(target)) {
      continue
    }
    const answer = convertOcrText(target, text)
    if (answer !== null) {
      filled[targetKey] = answer
      items.push({ field, questionKey: targetKey, text })
    }
  }
  return {
    answers: items.length > 0 ? { ...answers, ...filled } : answers,
    items
  }
}
