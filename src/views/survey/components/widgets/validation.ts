import type { SurveyAnswers, SurveyQuestion } from '@/api/survey/types'
import type { SurveyAnswerError, SurveyEvaluateResult } from '../schema'

import type { SurveyRenderContext } from './context'

import { isInexactNumber, isPlainObject } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'

import {
  asList,
  asMap,
  buildSlots,
  createDefaultStyle,
  isListReference,
  isNumberReference,
  normalizeAnswer,
  normalizeEvaluated,
  readKey,
  SURVEY_SCORE_CONFIG_TYPES,
  validateQuestionAnswer
} from '../schema'
import { getQuota, isSlotUnavailable } from './context'

const INEXACT_NUMBER = '数字位数过多，无法准确保存，请减少位数'

/** 取用于校验的答案：先清洗，再校验；动态行保留空行，使错误行号与界面一致 */
function getCheckedValue(
  question: SurveyQuestion,
  result: SurveyEvaluateResult,
  answers: SurveyAnswers
): unknown {
  if (
    question.type === SurveyQuestionTypeEnum.MATRIX_AUTO ||
    question.type === SurveyQuestionTypeEnum.SUBFORM
  ) {
    return asList(readKey(answers, question.key)).map(
      (row) => normalizeAnswer(question, [row])?.[0] ?? {}
    )
  }
  return normalizeEvaluated(question, result, answers)
}

/** 两个错误是否在同一位置 */
function isSameLocation(left: SurveyAnswerError, right: SurveyAnswerError): boolean {
  return left.rowKey === right.rowKey && left.columnKey === right.columnKey
}

/** 检查无法准确保存的数字；清洗会把原文转成近似值，因此须检查清洗前的答案 */
function getInexactErrors(
  question: SurveyQuestion,
  result: SurveyEvaluateResult,
  answers: SurveyAnswers
): SurveyAnswerError[] {
  const errors: SurveyAnswerError[] = []
  const addError = (rowKey: string, columnKey: string) => {
    const error: SurveyAnswerError = {
      questionKey: question.key,
      rowKey,
      columnKey,
      code: 'FORMAT',
      message: INEXACT_NUMBER
    }
    if (!errors.some((item) => isSameLocation(item, error))) {
      errors.push(error)
    }
  }
  const check = (value: unknown, subKeys: string[], rowKey: string, columnKey: string) => {
    if (isNumberReference(question, subKeys) && isInexactNumber(value)) {
      addError(rowKey, columnKey)
    }
  }
  const raw: unknown = readKey(answers, question.key)
  // 1. 自增矩阵、子表单逐行检查
  if (isListReference(question)) {
    asList(raw).forEach((row, index) => {
      Object.entries(asMap(row)).forEach(([key, value]) =>
        check(value, [key], `#${index + 1}`, key)
      )
    })
    return errors
  }
  // 2. 定位的经纬度，错误显示在整题上
  if (question.type === SurveyQuestionTypeEnum.LOCATION) {
    const { lat, lng } = asMap(raw)
    if (isInexactNumber(lng) || isInexactNumber(lat)) {
      addError('', '')
    }
    return errors
  }
  // 3. 单个数值
  if (!isPlainObject(raw)) {
    check(raw, [], '', '')
    return errors
  }
  // 4. 矩阵、填空与比重；已隐藏的行和选项不会提交，不检查
  const isProportion = question.type === SurveyQuestionTypeEnum.PROPORTION
  const isBlank =
    question.type === SurveyQuestionTypeEnum.MULTI_BLANK ||
    question.type === SurveyQuestionTypeEnum.HORZ_BLANK
  const validKeys = readKey(isProportion ? result.options : result.rows, question.key)
  for (const [key, value] of Object.entries(raw)) {
    if (validKeys && !validKeys.includes(key)) {
      continue
    }
    if (isPlainObject(value)) {
      Object.entries(value).forEach(([columnKey, cell]) =>
        check(cell, [key, columnKey], key, columnKey)
      )
    } else if (isProportion) {
      check(value, [key], '', '')
    } else if (isBlank) {
      check(value, [key], '', key)
    } else {
      check(value, [key], key, '')
    }
  }
  return errors
}

/** 校验单题，提示不含题号，供题目下方直接展示 */
export function getQuestionErrors(
  question: SurveyQuestion,
  result: SurveyEvaluateResult,
  answers: SurveyAnswers,
  context: SurveyRenderContext
): SurveyAnswerError[] {
  if (question.type === SurveyQuestionTypeEnum.FORMULA) {
    return []
  }
  // 1. 校验答案；无法准确保存的数字只提示位数问题，不提示近似值的错误
  const value = getCheckedValue(question, result, answers)
  const inexactErrors = getInexactErrors(question, result, answers)
  const isReasonMissing = SURVEY_SCORE_CONFIG_TYPES.includes(question.type) && value !== null // 已打分时，必填错误来自补充说明
  const answerErrors = validateQuestionAnswer(
    question,
    '',
    value,
    readKey(result.options, question.key),
    readKey(result.rows, question.key)
  )
    .filter((error) => !inexactErrors.some((item) => isSameLocation(item, error)))
    .map((error) => {
      const root = !error.rowKey && !error.columnKey
      const message =
        root && error.code === 'REQUIRED' && !isReasonMissing
          ? '此题为必答题'
          : error.message.replace(/^的/, '')
      return {
        ...error,
        message
      }
    })
  const errors = [...inexactErrors, ...answerErrors]
  if (errors.length > 0 || value === null) {
    return errors
  }
  // 2. 校验名额；最终以服务端为准
  const slots = buildSlots(
    { questions: [question], logicRules: [], style: createDefaultStyle() },
    { [question.key]: value }
  )
  const slot = slots.find((item) => isSlotUnavailable(context, question, item.itemKey))
  if (!slot) {
    return []
  }
  const message = getQuota(context, question, slot.itemKey)?.expired
    ? '所选时段已截止，请重新选择'
    : '所选项名额已满，请重新选择'
  return [{ questionKey: question.key, rowKey: '', columnKey: '', code: 'OPTION', message }]
}
