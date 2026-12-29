import type {
  SurveyShareQueryAnswerDetailRespVO,
  SurveyShareQueryRespVO
} from '@/api/survey/share/query'
import type { SurveyAnswers } from '@/api/survey/types'

import { isEqual } from 'lodash-es'

import { isBlankText, toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum, SurveyShareQueryFieldPermissionEnum } from '@/utils/constants'
import { cleanAnswers, evaluateLogic, readKey } from '@/views/survey/components/schema'

export const QUERY_ANSWER_MAX_COUNT = 20 // 单次查询最多返回的答卷数

const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/
/** 获取条件值：文本按原文精确匹配，手机号、邮箱等由服务端统一写法；数字不接受空格，需要去除 */
export function getConditionValue(type: string, value: string): string {
  return type === SurveyQuestionTypeEnum.INPUT_NUMBER ? value.trim() : value
}

/** 校验查询条件，返回错误提示，通过时返回空串 */
export function getConditionError(
  condition: SurveyShareQueryRespVO['conditions'][number],
  value: string
): string {
  const title = toPlainText(condition.title)
  if (isBlankText(value)) {
    return `请填写「${title}」`
  }
  if (
    condition.type === SurveyQuestionTypeEnum.INPUT_NUMBER &&
    !NUMBER_PATTERN.test(getConditionValue(condition.type, value))
  ) {
    return `「${title}」格式不正确，请输入数字，例如 12 或 12.5`
  }
  return ''
}

/**
 * 获取可改题目中有变化的答案
 *
 * @param detail 答卷详情
 * @param answers 当前答案
 * @returns 题目标识 → 新答案，清空或被逻辑隐藏的题目为 null
 */
export function getChangedAnswers(
  detail: Pick<SurveyShareQueryAnswerDetailRespVO, 'answers' | 'fields' | 'schema'>,
  answers: SurveyAnswers
): SurveyAnswers {
  const { fields, schema } = detail
  // 两侧使用同一套清洗规则，写法不同但含义相同的答案不算修改
  const before = cleanAnswers(schema, evaluateLogic(schema, detail.answers), detail.answers)
  const after = cleanAnswers(schema, evaluateLogic(schema, answers), answers)
  const changes: SurveyAnswers = {}
  for (const { key } of schema.questions) {
    if (readKey(fields, key) !== SurveyShareQueryFieldPermissionEnum.WRITE) {
      continue
    }
    const value = readKey(after, key) ?? null
    if (!isEqual(readKey(before, key) ?? null, value)) {
      changes[key] = value
    }
  }
  return changes
}
