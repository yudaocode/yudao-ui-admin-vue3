import type { SurveyAnswers, SurveyQuestion, SurveySchema } from '@/api/survey/types'

import { toPlainText, truncateText } from '@/utils'

import {
  evaluateFormula,
  findByKey,
  isListReference,
  isNumberReference,
  parseFormulaReferences,
  validateFormulaSyntax
} from '../../schema'

/** 可插入公式的引用 */
export interface FormulaReferenceOption {
  token: string // 插入公式的内容
  label: string // 题目、行、列的名称
  list: boolean // 是否为多行的列，只能放在聚合函数内
}

/** 获取题目可被公式引用的全部取值 */
export function getFormulaOptions(
  question: SurveyQuestion,
  questionLabel: string
): FormulaReferenceOption[] {
  const { rows, cols, blanks, options, children } = question
  const items = [...(rows ?? []), ...(cols ?? []), ...(blanks ?? []), ...(options ?? [])]
  const paths = [
    [],
    ...[...items, ...(children ?? [])].map((item) => [item.key]),
    ...(rows ?? []).flatMap((row) => (cols ?? []).map((col) => [row.key, col.key]))
  ]
  return paths
    .filter((path) => isNumberReference(question, path))
    .map((path) => ({
      token: `{${[question.key, ...path].join('.')}}`,
      label: [questionLabel, ...path.map((key) => getSubLabel(question, key))].join(' / '),
      list: isListReference(question)
    }))
}

/** 获取行、列、填空项、选项或子题的名称 */
function getSubLabel(question: SurveyQuestion, key: string): string {
  const axis =
    findByKey(question.rows, key) ??
    findByKey(question.cols, key) ??
    findByKey(question.blanks, key) ??
    findByKey(question.options, key)
  const text = axis ? axis.label : findByKey(question.children, key)?.title
  return truncateText(toPlainText(text), 12) || key
}

/** 把公式中的引用翻译为题目名称 */
export function translateFormula(
  expression: string,
  questionMap: Map<string, SurveyQuestion>,
  labels: Map<string, string>
): string {
  return expression.replace(/\{([a-zA-Z0-9_.]+)\}/g, (_, text: string) => {
    const [key, ...subKeys] = text.split('.')
    const question = questionMap.get(key)
    const names = question ? subKeys.map((subKey) => getSubLabel(question, subKey)) : []
    return `[${[labels.get(key) ?? '已删除的题目', ...names].join(' / ')}]`
  })
}

/**
 * 校验公式，返回第一个错误；合法时返回 null
 *
 * @param questions 公式题之前的题目
 */
export function getFormulaError(expression: string, questions: SurveyQuestion[]): string | null {
  const syntaxError = validateFormulaSyntax(expression)
  if (syntaxError) {
    return syntaxError
  }
  for (const { questionKey, subKeys, aggregated } of parseFormulaReferences(expression)) {
    const question = findByKey(questions, questionKey)
    if (!question) {
      return '只能引用前面的题目'
    }
    if (!isNumberReference(question, subKeys)) {
      return `无法从「${truncateText(toPlainText(question.title), 12)}」取到数字，请检查引用`
    }
    if (isListReference(question) && !aggregated) {
      return `「${truncateText(toPlainText(question.title), 12)}」有多行，须放在 SUM、AVG、MIN 或 MAX 内`
    }
  }
  return null
}

/** 获取公式中不重复的引用 */
export function getFormulaTokens(expression: string): string[] {
  const tokens = parseFormulaReferences(expression).map(
    ({ questionKey, subKeys }) => `{${[questionKey, ...subKeys].join('.')}}`
  )
  return [...new Set(tokens)]
}

/** 解析试算输入：逗号、空格或顿号分隔，忽略不是数字的内容 */
function parseSamples(text: string): number[] {
  return text
    .split(/[\s,，、;；]+/)
    .filter((item) => /^-?\d+(\.\d+)?$/.test(item))
    .map(Number)
}

/**
 * 用试算数据计算公式
 *
 * @param samples 引用 → 输入的数字；多行的列可用逗号分隔多个
 */
export function tryFormula(
  expression: string,
  precision: number | undefined,
  schema: SurveySchema,
  samples: Record<string, string>
): string | null {
  const answers: SurveyAnswers = {}
  for (const { questionKey, subKeys } of parseFormulaReferences(expression)) {
    const question = findByKey(schema.questions, questionKey)
    const values = parseSamples(samples[`{${[questionKey, ...subKeys].join('.')}}`] ?? '')
    if (!question || values.length === 0) {
      continue
    }
    const [first, second] = subKeys
    if (isListReference(question)) {
      const rows: Record<string, number>[] = (answers[questionKey] ??= [])
      values.forEach((value, index) => {
        rows[index] = { ...rows[index], [first]: value }
      })
    } else if (second) {
      const answer = (answers[questionKey] ??= {})
      answer[first] = { ...answer[first], [second]: values[0] }
    } else if (first) {
      answers[questionKey] = { ...answers[questionKey], [first]: values[0] }
    } else {
      answers[questionKey] = values[0]
    }
  }
  return evaluateFormula(expression, precision, schema, answers)
}
