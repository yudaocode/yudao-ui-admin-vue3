import type { SurveyAnswers, SurveyQuestion, SurveySchema } from '@/api/survey/types'

import dayjs from 'dayjs'

import { SurveyQuestionTypeEnum } from '@/utils/constants'

import { asKeys, normalizeAnswer, validateQuestionAnswer } from './answer'
import { getDateFormat, getDateGranularity } from './date'
import { applySetValueRules } from './logic'
import { getProp, isChoiceType, SURVEY_DEFAULT_VALUE_TYPES } from './question'

/** 获取题目在新答卷中的默认答案，没有设置或不可用时返回 null */
export function getDefaultAnswer(question: SurveyQuestion): any {
  if (!SURVEY_DEFAULT_VALUE_TYPES.includes(question.type)) {
    return null
  }
  // 1. 日期题的当前时间优先于默认值；超出可选范围时不填
  if (question.type === SurveyQuestionTypeEnum.DATE && getProp(question, 'defaultNow') === true) {
    const now = dayjs().format(getDateFormat(getDateGranularity(question)))
    return validateQuestionAnswer(question, '', now).length === 0 ? now : null
  }
  // 2. 选择题的默认值只有选项 Key，需转为答案的形态；已不存在的选项由归一化剔除
  const value = getProp(question, 'defaultValue')
  return normalizeAnswer(
    question,
    isChoiceType(question.type) ? { keys: asKeys(Array.isArray(value) ? value : [value]) } : value
  )
}

/**
 * 创建新答卷的初始答案，只用于没有任何已填内容的新答卷；隐藏题的默认值在提交前随隐藏题一并清除
 *
 * @param schema 问卷内容
 * @param prefill 预填答案，优先于题目的默认值
 */
export function createDefaultAnswers(
  schema: SurveySchema,
  prefill: SurveyAnswers = {}
): SurveyAnswers {
  const answers: SurveyAnswers = {}
  for (const question of schema.questions ?? []) {
    const value = getDefaultAnswer(question)
    if (value !== null) {
      answers[question.key] = value
    }
  }
  // 默认值、预填答案已满足条件的赋值规则立即执行
  return applySetValueRules(schema, { ...answers, ...prefill }).answers
}
