import type { SurveyQuestion, SurveySchema } from '@/api/survey/types'

import { SurveyPaginationModeEnum, SurveyQuestionTypeEnum } from '@/utils/constants'

import { isAnswerable } from './question'
import { getAnswerableQuestions } from './schema'

/** 获取随机池的题目：没有设为固定题的可作答题目 */
export function getRandomDrawPool(schema: SurveySchema): SurveyQuestion[] {
  const fixedKeys = schema.style.fixedQuestionKeys ?? []
  return getAnswerableQuestions(schema).filter((question) => !fixedKeys.includes(question.key))
}

/** 抽题：保留全部固定题，再从随机池中无放回抽取；只用于预览，正式填写以服务端的结果为准 */
export function drawQuestionKeys(schema: SurveySchema): string[] | undefined {
  if (!schema.style.randomDrawEnabled) {
    return undefined
  }
  const pool = getRandomDrawPool(schema).map((question) => question.key)
  const undrawnKeys = new Set(pool)
  for (let i = 0; i < (schema.style.randomDrawCount ?? 0) && pool.length > 0; i++) {
    const [key] = pool.splice(Math.floor(Math.random() * pool.length), 1)
    undrawnKeys.delete(key)
  }
  return getAnswerableQuestions(schema)
    .map((question) => question.key)
    .filter((key) => !undrawnKeys.has(key))
}

/** 构建只包含抽中题目的问卷内容；说明与分页全部保留，与服务端的求值范围一致。没有抽题结果时返回原内容 */
export function buildDrawnSchema(
  schema: SurveySchema,
  drawnQuestionKeys?: string[] | null
): SurveySchema {
  if (!drawnQuestionKeys?.length) {
    return schema
  }
  const keys = new Set(drawnQuestionKeys)
  return {
    ...schema,
    questions: schema.questions.filter(
      (question) => keys.has(question.key) || !isAnswerable(question.type)
    )
  }
}

/** 获取题目全部没有抽中的页中，不再需要展示的说明；原本就只有说明的页不受影响 */
export function getUndrawnPageKeys(
  schema: SurveySchema,
  drawnQuestionKeys?: string[] | null
): Set<string> {
  const result = new Set<string>()
  if (!drawnQuestionKeys?.length || schema.style.paginationMode !== SurveyPaginationModeEnum.PAGE) {
    return result
  }
  const drawnKeys = new Set(drawnQuestionKeys)
  const pages: SurveyQuestion[][] = [[]]
  for (const question of schema.questions) {
    if (question.type === SurveyQuestionTypeEnum.PAGE_BREAK) {
      pages.push([])
    } else {
      pages[pages.length - 1].push(question)
    }
  }
  for (const page of pages) {
    const questions = page.filter((question) => isAnswerable(question.type))
    if (questions.length > 0 && !questions.some((question) => drawnKeys.has(question.key))) {
      page.forEach((question) => result.add(question.key))
    }
  }
  return result
}

/** 随机池的题目改为非必填，用于补录：服务端把已作答的随机池题目视为抽中 */
export function relaxRandomDrawPool(schema: SurveySchema): SurveySchema {
  if (!schema.style.randomDrawEnabled) {
    return schema
  }
  const poolKeys = new Set(getRandomDrawPool(schema).map((question) => question.key))
  return {
    ...schema,
    questions: schema.questions.map((question) =>
      poolKeys.has(question.key) ? { ...question, required: false } : question
    )
  }
}
