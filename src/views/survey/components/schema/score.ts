import type {
  SurveyEvaluationItem,
  SurveyEvaluationLevel,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/schema'
import type { SurveyScoreRange } from './types'

import { addNumber, multiplyNumber, parseNumber, roundNumber, toNumberText } from '@/utils'
import { SurveyEvaluationModeEnum, SurveyQuestionTypeEnum } from '@/utils/constants'

import { readKey } from './answer'
import {
  getKeys,
  getNumberRule,
  getQuestionTypeMeta,
  isChoiceType,
  isNumberType,
  SURVEY_MULTI_CHOICE_TYPES
} from './question'
import { getQuestionMap } from './schema'

const SCORE_SCALE = 2 // 分值的小数位数

const TOTAL_MAX = 99999999.99 // 总分的最大绝对值，对应 total_score DECIMAL(10,2)

/** 理论分 */
interface ScoreRange {
  min: number // 最低分
  max: number // 最高分
}

const EMPTY_RANGE: ScoreRange = { min: 0, max: 0 }

/** 计算测评的理论分；没有测评配置时返回 null */
export function getScoreRange(schema: SurveySchema): SurveyScoreRange | null {
  const evaluation = schema.evaluation
  if (!evaluation) {
    return null
  }
  const questionMap = getQuestionMap(schema)
  const dimensions = evaluation.dimensions ?? []
  const dimensionRanges = dimensions.map(() => EMPTY_RANGE)
  let total = EMPTY_RANGE
  for (const item of evaluation.items ?? []) {
    const question = questionMap.get(item.questionKey)
    if (!question) {
      continue
    }
    const range = getItemRange(question, item)
    total = addRange(total, range)
    dimensions.forEach((dimension, index) => {
      if (dimension.key === item.dimensionKey) {
        dimensionRanges[index] = addRange(dimensionRanges[index], range)
      }
    })
  }
  return {
    ...formatRange(total),
    dimensions: dimensionRanges.map(formatRange)
  }
}

/** 校验总分的理论区间能否保存，返回错误列表；数值题未设上下限时无法预知，由计分时校验 */
export function validateScoreRange(schema: SurveySchema): string[] {
  const range = getScoreRange(schema)
  if (!range) {
    return []
  }
  const errors: string[] = []
  if (Number(range.max) > TOTAL_MAX) {
    errors.push(`总分的理论最高分 ${range.max} 不能大于 ${TOTAL_MAX}`)
  }
  if (Number(range.min) < -TOTAL_MAX) {
    errors.push(`总分的理论最低分 ${range.min} 不能小于 ${-TOTAL_MAX}`)
  }
  return errors
}

/** 校验总分与各维度的等级区间，返回错误列表 */
export function validateScoreLevels(schema: SurveySchema): string[] {
  const range = getScoreRange(schema)
  if (!range) {
    return []
  }
  return [
    ...validateLevels('总分', schema.evaluation!.levels, range.min),
    ...(schema.evaluation!.dimensions ?? []).flatMap((dimension, index) =>
      validateLevels(`维度「${dimension.name}」`, dimension.levels, range.dimensions[index].min)
    )
  ]
}

/** 校验一组等级：首级覆盖理论最低分，前后相接，只有最后一级不设上限 */
function validateLevels(
  name: string,
  levels: SurveyEvaluationLevel[] | undefined,
  scoreMin: string
): string[] {
  const errors: string[] = []
  let previousMax: number | null = null
  levels?.forEach((level, index) => {
    const label = `${name}的等级「${level.name}」`
    const last = index === levels.length - 1
    const min = parseNumber(level.min)
    const max = parseNumber(level.max)
    if (min === null) {
      errors.push(`${label}缺少下限`)
    } else if (max !== null && min >= max) {
      errors.push(`${label}的下限必须小于上限`)
    }
    if (last !== (max === null)) {
      errors.push(last ? `${label}是最后一级，不能设置上限` : `${label}缺少上限`)
    }
    if (index === 0 && min !== null && min > Number(scoreMin)) {
      errors.push(`${label}的下限不能大于理论最低分 ${scoreMin}`)
    }
    if (previousMax !== null && min !== null && previousMax !== min) {
      errors.push(`${label}的下限必须等于上一级的上限`)
    }
    previousMax = max
  })
  return errors
}

/** 累加理论分 */
function addRange(a: ScoreRange, b: ScoreRange): ScoreRange {
  return {
    min: addNumber(a.min, b.min),
    max: addNumber(a.max, b.max)
  }
}

/** 保留 2 位小数并去尾零 */
function formatRange({ min, max }: ScoreRange) {
  return {
    min: toNumberText(roundNumber(min, SCORE_SCALE)),
    max: toNumberText(roundNumber(max, SCORE_SCALE))
  }
}

/** 单题理论分；0 恒为可能值，对应未答；未知题型恒为 0 */
function getItemRange(question: SurveyQuestion, item: SurveyEvaluationItem): ScoreRange {
  const type = question.type
  if (!getQuestionTypeMeta(type)) {
    return EMPTY_RANGE
  }
  switch (item.mode) {
    case SurveyEvaluationModeEnum.ALL_CORRECT:
      return toRange(toScore(item.fullScore))
    case SurveyEvaluationModeEnum.NUMBER_VALUE:
      return isNumberType(type) ? getNumberRange(question, item) : EMPTY_RANGE
    case SurveyEvaluationModeEnum.OPTION_SUM:
      return isChoiceType(type)
        ? getKeysRange(item, getKeys(question.options), SURVEY_MULTI_CHOICE_TYPES.includes(type))
        : EMPTY_RANGE
    case SurveyEvaluationModeEnum.MATRIX_ROW: {
      const row = getRowRange(question, item)
      const rowCount = question.rows?.length ?? 0
      return {
        min: multiplyNumber(row.min, rowCount),
        max: multiplyNumber(row.max, rowCount)
      }
    }
    default:
      return EMPTY_RANGE
  }
}

/** 矩阵单行理论分 */
function getRowRange(question: SurveyQuestion, item: SurveyEvaluationItem): ScoreRange {
  switch (question.type) {
    case SurveyQuestionTypeEnum.MATRIX_RADIO:
    case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
      return getKeysRange(
        item,
        getKeys(question.cols),
        question.type === SurveyQuestionTypeEnum.MATRIX_CHECKBOX
      )
    case SurveyQuestionTypeEnum.MATRIX_SCALE:
    case SurveyQuestionTypeEnum.MATRIX_RATE:
    case SurveyQuestionTypeEnum.MATRIX_SLIDER:
      return getNumberRange(question, item)
    default:
      return EMPTY_RANGE
  }
}

/** 选项理论分：单选取最值，多选分别累加正负分 */
function getKeysRange(item: SurveyEvaluationItem, keys: string[], multiple: boolean): ScoreRange {
  const scores = keys.map((key) => getKeyScore(item, key))
  if (!multiple) {
    return toRange(...scores)
  }
  const sum = (sign: number) =>
    scores.filter((score) => Math.sign(score) === sign).reduce(addNumber, 0)
  return {
    min: sum(-1),
    max: sum(1)
  }
}

/** 数值题理论分：上限未知时取配置的满分 */
function getNumberRange(question: SurveyQuestion, item: SurveyEvaluationItem): ScoreRange {
  const rule = getNumberRule(question)
  const factor = getFactor(item)
  return toRange(
    multiplyNumber(rule.min ?? 0, factor),
    rule.max === null ? toScore(item.fullScore) : multiplyNumber(rule.max, factor)
  )
}

/** 取包含 0 在内的最值 */
function toRange(...values: number[]): ScoreRange {
  return {
    min: Math.min(0, ...values),
    max: Math.max(0, ...values)
  }
}

/** 获取选项或列的分值，未配置为 0 */
function getKeyScore(item: SurveyEvaluationItem, key: string): number {
  return toScore(readKey(item.scores, key))
}

/** 获取数值系数，默认 1 */
function getFactor(item: SurveyEvaluationItem): number {
  return parseNumber(item.factor) ?? 1
}

/** 转分值，空值为 0 */
function toScore(value?: number | null): number {
  return parseNumber(value) ?? 0
}
