import type { SurveyAnswers, SurveyQuestion, SurveySchema } from '@/api/survey/types'

import { isInexactNumber, isPlainObject } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  asList,
  asMap,
  getQuestionTypeMeta,
  isAnswerable,
  normalizeAnswer,
  readKey,
  SURVEY_GENERATED_TYPES
} from '@/views/survey/components/schema'

/** 归一化后的数值与原文大小不同时换回原文，由校验提示修改，避免静默变成近似值 */
function keepInexactNumbers(source: unknown, answer: unknown): unknown {
  if (typeof answer === 'number') {
    return isInexactNumber(source) ? source : answer
  }
  if (!isPlainObject(answer)) {
    return answer
  }
  return Object.fromEntries(
    Object.entries(answer).map(([key, value]) => [
      key,
      keepInexactNumbers(readKey(asMap(source), key), value)
    ])
  )
}

/** 归一化填写中的答案，保留无法准确表示的数字原文 */
function normalizeFillAnswer(question: SurveyQuestion, source: unknown): unknown {
  if (
    question.type !== SurveyQuestionTypeEnum.MATRIX_AUTO &&
    question.type !== SurveyQuestionTypeEnum.SUBFORM
  ) {
    return keepInexactNumbers(source, normalizeAnswer(question, source))
  }
  // 归一化会剔除空行，逐行处理才能与原文对应
  const rows = asList(source)
    .map((row) => keepInexactNumbers(row, normalizeAnswer(question, [row])?.[0]))
    .filter((row) => row !== undefined)
  return rows.length > 0 ? rows : null
}

/** 遍历可填写的题目，收集非空答案；公式、随机编号由系统产生，不收集 */
function collectAnswers(
  schema: SurveySchema,
  getAnswer: (question: SurveyQuestion) => unknown
): SurveyAnswers {
  const answers: SurveyAnswers = {}
  for (const question of schema.questions) {
    if (!isAnswerable(question.type) || SURVEY_GENERATED_TYPES.includes(question.type)) {
      continue
    }
    const answer = normalizeFillAnswer(question, getAnswer(question))
    if (answer !== null) {
      answers[question.key] = answer
    }
  }
  return answers
}

/** 按题目 Key 恢复答案，剔除当前版本中已不存在的题目与选项 */
export function restoreAnswers(schema: SurveySchema, source: SurveyAnswers): SurveyAnswers {
  return collectAnswers(schema, (question) => readKey(source, question.key))
}

/** 移除手机号、邮箱、身份证等敏感答案，本地草稿不保存这些内容 */
export function removeSensitiveAnswers(
  schema: SurveySchema,
  answers: SurveyAnswers
): SurveyAnswers {
  return collectAnswers(schema, (question) => {
    if (getQuestionTypeMeta(question.type)?.pii) {
      return undefined
    }
    const answer = readKey(answers, question.key)
    if (question.type !== SurveyQuestionTypeEnum.SUBFORM) {
      return answer
    }
    const keys = (question.children ?? [])
      .filter((child) => getQuestionTypeMeta(child.type)?.pii)
      .map((child) => child.key)
    return asList(answer).map((row) =>
      Object.fromEntries(Object.entries(asMap(row)).filter(([key]) => !keys.includes(key)))
    )
  })
}
