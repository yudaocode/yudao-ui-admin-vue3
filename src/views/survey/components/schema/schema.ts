import type { SurveyQuestion, SurveySchema, SurveyStyleConfig } from '@/api/survey/schema'

import { isPlainObject } from '@/utils'

import { isAnswerable } from './question'
import { createDefaultStyle } from './theme'

/** 创建问卷内容，默认没有题目、使用默认外观 */
export function createSchema(
  questions: SurveyQuestion[] = [],
  style?: SurveyStyleConfig | null
): SurveySchema {
  return {
    questions,
    logicRules: [],
    style: style ?? createDefaultStyle()
  }
}

/** 解析问卷内容，补齐缺失或类型不符的列表与外观，未知主题回退为默认主题；入参为 JSON 字符串或对象，不修改入参 */
export function parseSchema(content?: string | Partial<SurveySchema> | null): SurveySchema {
  const data: unknown =
    typeof content === 'string' && content.trim() ? JSON.parse(content) : content
  const source: Partial<SurveySchema> = isPlainObject(data) ? data : {}
  // 没有值的外观字段使用默认值
  const styleSource: Record<string, any> = isPlainObject(source.style) ? source.style : {}
  const style = Object.fromEntries(
    Object.entries(styleSource).filter(([, value]) => value !== null && value !== undefined)
  )
  const defaultStyle = createDefaultStyle(style.theme)
  return {
    ...source,
    questions: Array.isArray(source.questions) ? source.questions : [],
    logicRules: Array.isArray(source.logicRules) ? source.logicRules : [],
    style: {
      ...defaultStyle,
      ...style,
      theme: defaultStyle.theme
    }
  }
}

/** 获取题目 Key → 题目，重复 Key 取第一个 */
export function getQuestionMap(schema: SurveySchema): Map<string, SurveyQuestion> {
  const map = new Map<string, SurveyQuestion>()
  for (const question of schema.questions ?? []) {
    if (!map.has(question.key)) {
      map.set(question.key, question)
    }
  }
  return map
}

/** 获取题目 Key → 题序，重复 Key 取第一个 */
export function getQuestionOrderMap(questions?: SurveyQuestion[]): Map<string, number> {
  const map = new Map<string, number>()
  questions?.forEach((question, index) => {
    if (!map.has(question.key)) {
      map.set(question.key, index)
    }
  })
  return map
}

/** 获取可答题列表 */
export function getAnswerableQuestions(schema: SurveySchema): SurveyQuestion[] {
  return (schema.questions ?? []).filter((question) => isAnswerable(question.type))
}
