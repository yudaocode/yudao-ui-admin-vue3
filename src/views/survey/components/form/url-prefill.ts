import type { SurveyAnswers, SurveyQuestion, SurveySchema } from '@/api/survey/types'

import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum, SurveyShareParamEnum } from '@/utils/constants'
import {
  findByKey,
  isMultiChoice,
  normalizeAnswer,
  readKey,
  validateQuestionAnswer
} from '@/views/survey/components/schema'

/** 链接参数，与路由的 query 一致；重复的参数为数组 */
export type UrlPrefillQuery = Record<string, unknown>

const RESERVED_PARAMS: string[] = [
  ...Object.values(SurveyShareParamEnum),
  'code', // 微信授权回调
  'state', // 微信授权回调
  'preview',
  'id' // 员工填写页的问卷编号
] // 系统使用的链接参数，不作为题目的预填值

const TEXT_TYPES: string[] = [
  SurveyQuestionTypeEnum.INPUT_TEXT,
  SurveyQuestionTypeEnum.INPUT_TEXTAREA,
  SurveyQuestionTypeEnum.INPUT_MOBILE,
  SurveyQuestionTypeEnum.INPUT_EMAIL,
  SurveyQuestionTypeEnum.INPUT_ID_CARD,
  SurveyQuestionTypeEnum.INPUT_NUMBER,
  SurveyQuestionTypeEnum.DATE,
  SurveyQuestionTypeEnum.TIME
] // 直接使用参数值的题型；格式与范围在提交时校验，填写者可以看到并修改

const LIMITED_TYPES: string[] = [
  SurveyQuestionTypeEnum.COLOR,
  SurveyQuestionTypeEnum.RATE,
  SurveyQuestionTypeEnum.SCALE,
  SurveyQuestionTypeEnum.NPS,
  SurveyQuestionTypeEnum.SLIDER
] // 控件无法展示无效值的题型；参数值无效时不预填，避免提交时才报错

const CHOICE_TYPES: string[] = [
  SurveyQuestionTypeEnum.RADIO,
  SurveyQuestionTypeEnum.SELECT_RADIO,
  SurveyQuestionTypeEnum.IMAGE_RADIO,
  SurveyQuestionTypeEnum.BOOLEAN,
  SurveyQuestionTypeEnum.CHECKBOX,
  SurveyQuestionTypeEnum.SELECT_CHECKBOX,
  SurveyQuestionTypeEnum.IMAGE_CHECKBOX
]

const BOOLEAN_TEXTS = [
  ['是', 'true', '1'],
  ['否', 'false', '0']
] // 判断题的通用写法，依次对应第 1、2 个选项；首项为选项的默认名称

/** 题型是否支持通过链接参数预填 */
export function isUrlPrefillable(type: string): boolean {
  return [...TEXT_TYPES, ...LIMITED_TYPES, ...CHOICE_TYPES].includes(type)
}

/** 去掉系统使用的参数，用于跳转到其它填写页时保留预填内容 */
export function omitReservedParams<T extends UrlPrefillQuery>(query: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(query).filter(([key]) => !RESERVED_PARAMS.includes(key))
  ) as Partial<T>
}

/** 读取参数值，重复的参数取第一个；没有时返回空串 */
function getParamText(query: UrlPrefillQuery, key: string): string {
  const raw = readKey(query, key)
  const value = Array.isArray(raw) ? raw[0] : raw
  return typeof value === 'string' ? value.trim() : ''
}

/** 查找选项的 Key：先匹配 Key，再匹配名称；没有匹配时返回空串 */
function findOptionKey({ options = [] }: SurveyQuestion, text: string): string {
  const option =
    findByKey(options, text) ?? options.find((item) => toPlainText(item.label) === text)
  return option?.key ?? ''
}

/** 查找判断题的选项 Key，兼容 true、1、是 等写法 */
function findBooleanKey(question: SurveyQuestion, text: string): string {
  const key = findOptionKey(question, text)
  if (key) {
    return key
  }
  const index = BOOLEAN_TEXTS.findIndex((texts) => texts.includes(text.toLowerCase()))
  if (index < 0) {
    return ''
  }
  // 选项可能调整过顺序，优先取名称为「是」「否」的选项
  return findOptionKey(question, BOOLEAN_TEXTS[index][0]) || question.options?.[index]?.key || ''
}

/** 解析选中的选项 Key；多选用英文逗号分隔，名称自身包含逗号时按整段匹配 */
function parseOptionKeys(question: SurveyQuestion, text: string): string[] {
  if (question.type === SurveyQuestionTypeEnum.BOOLEAN) {
    return [findBooleanKey(question, text)].filter(Boolean)
  }
  const key = findOptionKey(question, text)
  if (key || !isMultiChoice(question)) {
    return [key].filter(Boolean)
  }
  const keys = text.split(',').map((item) => findOptionKey(question, item.trim()))
  return [...new Set(keys)].filter(Boolean)
}

/** 将参数值转为题目的答案，不支持或无法识别时返回 null */
function parseAnswer(question: SurveyQuestion, text: string): any {
  const { type } = question
  if (CHOICE_TYPES.includes(type)) {
    return normalizeAnswer(question, { keys: parseOptionKeys(question, text) })
  }
  if (TEXT_TYPES.includes(type)) {
    return normalizeAnswer(question, text)
  }
  if (LIMITED_TYPES.includes(type)) {
    // 颜色中的 # 在链接里需要编码，兼容省略 # 的写法
    const color = type === SurveyQuestionTypeEnum.COLOR && !text.startsWith('#')
    const answer = normalizeAnswer(question, color ? `#${text}` : text)
    return validateQuestionAnswer(question, '', answer).length === 0 ? answer : null
  }
  return null
}

/**
 * 按题目 Key 从链接参数中解析预填答案，用于没有草稿与上次答卷的新答卷
 *
 * @param schema 问卷内容
 * @param query 链接参数
 * @returns 预填答案，只包含能够识别的题目
 */
export function createUrlPrefillAnswers(
  schema: SurveySchema,
  query: UrlPrefillQuery
): SurveyAnswers {
  const answers: SurveyAnswers = {}
  for (const question of schema.questions ?? []) {
    const text = RESERVED_PARAMS.includes(question.key) ? '' : getParamText(query, question.key)
    const answer = text ? parseAnswer(question, text) : null
    if (answer !== null) {
      answers[question.key] = answer
    }
  }
  return answers
}
