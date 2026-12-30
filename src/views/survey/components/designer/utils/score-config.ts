import type { SurveyQuestion, SurveyScoreConfig } from '@/api/survey/types'

import { roundNumber, toNumberText, toPlainText, trimBlank } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'

import {
  getNumberRule,
  getProp,
  getScoreConfig,
  SURVEY_DEFAULT_REASON_PLACEHOLDER
} from '../../schema'
import { toRichText } from './question'

const MAX_SCORE_COUNT = 101 // 防止错误配置生成过多分值
const SATISFACTION_LABELS = ['非常不满意', '不满意', '一般', '满意', '非常满意']
const MAX_EXPLAIN_ONLY_SCORE = 5 // 最大值不超过此值时，快捷填充只填释义，不开启追问
const LOW_SCORE_RATE = 0.6 // 低分在分值范围中的占比上限，0 至 10 分制为 0 至 6 分

/** 分值设置的表单行，文案为纯文本 */
export interface ScoreConfigRow {
  value: number // 分值
  explain: string // 分值释义
  showInput: boolean // 是否追问
  placeholder: string // 追问提示
  required: boolean // 追问是否必填
}

/** 获取题目可选的全部分值；数字样式的评分没有半星 */
function getScoreValues(question: SurveyQuestion): number[] {
  const rule = getNumberRule(question)
  const integerOnly =
    question.type !== SurveyQuestionTypeEnum.RATE || getProp(question, 'icon') === 'number'
  const step = integerOnly ? 1 : (rule.step ?? 1)
  const min = integerOnly ? Math.ceil(rule.min ?? 0) : (rule.min ?? 0)
  const count = Math.floor(((rule.max ?? 0) - min) / step) + 1
  return Array.from({ length: Math.max(0, Math.min(MAX_SCORE_COUNT, count)) }, (_, index) =>
    roundNumber(min + index * step, 1)
  )
}

/** 获取分值设置的表单行，每个可选分值一行 */
export function getScoreConfigRows(question: SurveyQuestion): ScoreConfigRow[] {
  return getScoreValues(question).map((value) => {
    const config = getScoreConfig(question, value)
    return {
      value,
      explain: toPlainText(config.explain),
      showInput: config.showInput === true,
      placeholder: toPlainText(config.placeholder),
      required: config.required === true
    }
  })
}

/** 获取已设置释义或追问的分值个数 */
export function getScoreConfigCount(question: SurveyQuestion): number {
  return getScoreConfigRows(question).filter((row) => row.explain || row.showInput).length
}

/** 表单行转为题型属性，未设置的分值不保存；全部未设置时返回 undefined */
export function toScoreConfigs(
  rows: ScoreConfigRow[]
): Record<string, SurveyScoreConfig> | undefined {
  const configs: Record<string, SurveyScoreConfig> = {}
  for (const row of rows) {
    const explain = toRichText(trimBlank(row.explain))
    if (!explain && !row.showInput) {
      continue
    }
    const config: SurveyScoreConfig = explain ? { explain } : {}
    if (row.showInput) {
      config.showInput = true
      config.placeholder =
        toRichText(trimBlank(row.placeholder)) || SURVEY_DEFAULT_REASON_PLACEHOLDER
      config.required = row.required
    }
    configs[toNumberText(row.value)] = config
  }
  return Object.keys(configs).length > 0 ? configs : undefined
}

/** 按满意度填充各分值的释义；超过 5 分制时，低分同时开启追问 */
export function fillSatisfaction(rows: ScoreConfigRow[]): ScoreConfigRow[] {
  const min = Math.ceil(rows[0]?.value ?? 0)
  const max = rows[rows.length - 1]?.value ?? 0
  return rows.map((row) => {
    const rate = max > min ? Math.max(0, (row.value - min) / (max - min)) : 1
    const result = {
      ...row,
      explain: SATISFACTION_LABELS[Math.round(rate * (SATISFACTION_LABELS.length - 1))]
    }
    if (max <= MAX_EXPLAIN_ONLY_SCORE || rate > LOW_SCORE_RATE) {
      return result
    }
    return {
      ...result,
      showInput: true,
      placeholder: row.placeholder || SURVEY_DEFAULT_REASON_PLACEHOLDER
    }
  })
}
