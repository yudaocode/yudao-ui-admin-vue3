import type {
  SurveyAnswers,
  SurveyAxis,
  SurveyLogicCondition,
  SurveyLogicRule,
  SurveyOption,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/types'
import type { SurveyEvaluateResult } from './types'

import {
  addNumber,
  divideNumber,
  escapeHtml,
  isBlankText,
  multiplyNumber,
  parseNumber,
  roundNumber,
  toNumberText,
  toPlainText,
  trimBlank,
  truncateText
} from '@/utils'
import {
  SurveyCellTypeEnum,
  SurveyLogicActionEnum,
  SurveyLogicApplyToEnum,
  SurveyLogicMatchEnum,
  SurveyLogicModeEnum,
  SurveyLogicOperatorEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'

import {
  asKeys,
  asList,
  asMap,
  getScoreAnswerValue,
  getVisibleAnswer,
  isBookingDate,
  isBookingSlot,
  isSameKeys,
  normalizeAnswer,
  normalizeAnswerText,
  normalizeEvaluated,
  normalizeFormatText,
  readKey,
  toText
} from './answer'
import {
  findByKey,
  getCellOptions,
  getCellType,
  getIntProp,
  getKeys,
  getNestedKeys,
  getProp,
  getQuestionTypeMeta,
  isChoiceType,
  isFixedMatrixType,
  isNumberType,
  isStorableNumber,
  SURVEY_BLANK_TYPES,
  SURVEY_CHOICE_CELL_TYPES,
  SURVEY_NUMBER_MAX_SCALE,
  SURVEY_NUMBER_TYPES
} from './question'
import { getQuestionMap, getQuestionOrderMap } from './schema'

export const SURVEY_FORMULA_FUNCTIONS = ['SUM', 'AVG', 'MIN', 'MAX', 'ROUND']

const DEFAULT_FORMULA_PRECISION = 2

const KEY_SOURCE = '[a-zA-Z][a-zA-Z0-9_]{0,31}'
const FORMULA_REFERENCE_SOURCE = `\\{(${KEY_SOURCE}(?:\\.${KEY_SOURCE}){0,2})\\}` // {题.行或项.列}，题目 Key 之后最多两级
const FORMULA_TOKEN_SOURCE = `[ \\t\\r\\n]*(?:(\\d{1,20}(?:\\.\\d{1,10})?)|${FORMULA_REFERENCE_SOURCE}|([A-Z]+)|([-+*/(),]))`
const FORMULA_MAX_LENGTH = 1000
const FORMULA_MAX_DEPTH = 50 // 嵌套上限，防止恶意公式撑爆调用栈

const PIPING_PLACEHOLDER = '____' // 未答、不可见或题目不存在时的占位

const PIPING_TOKEN_SOURCE = `\\{\\{(${KEY_SOURCE})\\}\\}` // {{题}}
const PIPING_MAX_LENGTH = 100 // 单个引用最多展示的码点数

// ========== 条件 ==========

/** 条件左值；ordered 为可按字符串序比较的日期时间，none 只能判断是否已答 */
type Operand =
  | { kind: 'number'; value: number }
  | { kind: 'ordered'; value: string }
  | { kind: 'text'; value: string; format?: string | null } // format 为填空项的文本格式
  | { kind: 'keys' | 'path'; value: string[] }
  | { kind: 'none' }

/**
 * 规则的条件是否成立；没有条件时视为成立
 *
 * 未答时除 not_answered 外一律不成立；缺少比较值或操作符不适用时不成立
 *
 * @param rule 规则
 * @param questionMap 题目 Map
 * @param answers 可见题归一化后的答案
 */
function matchLogicRule(
  rule: SurveyLogicRule,
  questionMap: Map<string, SurveyQuestion>,
  answers: SurveyAnswers
): boolean {
  const conditions = rule.conditions ?? []
  if (conditions.length === 0) {
    return true
  }
  const match = (condition: SurveyLogicCondition) => matchCondition(condition, questionMap, answers)
  return rule.match === SurveyLogicMatchEnum.ANY ? conditions.some(match) : conditions.every(match)
}

/** 单个条件是否成立 */
function matchCondition(
  condition: SurveyLogicCondition,
  questionMap: Map<string, SurveyQuestion>,
  answers: SurveyAnswers
): boolean {
  const question = questionMap.get(condition.questionKey)
  const answer = readKey(answers, condition.questionKey) ?? null
  const operand =
    question && answer !== null
      ? getOperand(question, answer, condition.rowKey, condition.colKey)
      : null
  if (condition.op === SurveyLogicOperatorEnum.NOT_ANSWERED) {
    return !operand
  }
  if (!operand) {
    return false
  }
  return (
    condition.op === SurveyLogicOperatorEnum.ANSWERED ||
    compareOperand(question!, operand, condition)
  )
}

/** 构建数值左值 */
function toNumberOperand(value: unknown): Operand | null {
  const number = parseNumber(value)
  return number === null ? null : { kind: 'number', value: number }
}

/** 取条件左值；对应的行、列、填空项未答时返回 null */
function getOperand(
  question: SurveyQuestion,
  answer: any,
  rowKey?: string,
  columnKey?: string
): Operand | null {
  const type = question.type
  if (isChoiceType(type)) {
    return {
      kind: 'keys',
      value: asKeys(answer.keys)
    }
  }
  if (isNumberType(type)) {
    return toNumberOperand(getScoreAnswerValue(answer))
  }
  if (isFixedMatrixType(type)) {
    return getMatrixOperand(question, answer, rowKey, columnKey)
  }
  const subKey = columnKey || rowKey
  switch (type) {
    case SurveyQuestionTypeEnum.INPUT_TEXT:
    case SurveyQuestionTypeEnum.INPUT_TEXTAREA:
    case SurveyQuestionTypeEnum.INPUT_MOBILE:
    case SurveyQuestionTypeEnum.INPUT_EMAIL:
    case SurveyQuestionTypeEnum.INPUT_ID_CARD:
    case SurveyQuestionTypeEnum.COLOR:
      return {
        kind: 'text',
        value: answer
      }
    case SurveyQuestionTypeEnum.DATE:
    case SurveyQuestionTypeEnum.TIME:
      return {
        kind: 'ordered',
        value: answer
      }
    case SurveyQuestionTypeEnum.DATE_RANGE:
      return {
        kind: 'ordered',
        value: answer.start
      }
    case SurveyQuestionTypeEnum.CASCADER:
    case SurveyQuestionTypeEnum.ADDRESS:
      return {
        kind: 'path',
        value: asKeys(answer.paths)
      }
    case SurveyQuestionTypeEnum.SORT: {
      if (!subKey) {
        return {
          kind: 'none'
        }
      }
      const index = asKeys(answer).indexOf(subKey)
      return index < 0 ? null : toNumberOperand(index + 1)
    }
    case SurveyQuestionTypeEnum.PROPORTION:
      return subKey ? toNumberOperand(readKey(answer, subKey)) : { kind: 'none' }
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK:
      return subKey
        ? getCellOperand(question, findByKey(question.blanks, subKey), readKey(answer, subKey))
        : { kind: 'none' }
    default:
      return {
        kind: 'none'
      }
  }
}

/** 取矩阵的条件左值 */
function getMatrixOperand(
  question: SurveyQuestion,
  answer: any,
  rowKey?: string,
  columnKey?: string
): Operand | null {
  if (!rowKey) {
    return {
      kind: 'none'
    }
  }
  const row = readKey(answer, rowKey) ?? null
  if (row === null) {
    return null
  }
  switch (question.type) {
    case SurveyQuestionTypeEnum.MATRIX_RADIO:
      return {
        kind: 'keys',
        value: [toText(row)]
      }
    case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
      return {
        kind: 'keys',
        value: asKeys(row)
      }
    case SurveyQuestionTypeEnum.MATRIX_SCALE:
    case SurveyQuestionTypeEnum.MATRIX_RATE:
    case SurveyQuestionTypeEnum.MATRIX_SLIDER:
      return toNumberOperand(row)
    default:
      return columnKey
        ? getCellOperand(
            question,
            findByKey(question.cols, columnKey),
            readKey(asMap(row), columnKey)
          )
        : { kind: 'none' }
  }
}

/** 取单元格、填空项的条件左值 */
function getCellOperand(
  question: SurveyQuestion,
  axis: SurveyAxis | undefined,
  cell: any
): Operand | null {
  if (!axis || cell === null || cell === undefined) {
    return null
  }
  switch (getCellType(question, axis)) {
    case SurveyCellTypeEnum.NUMBER:
      return toNumberOperand(cell)
    case SurveyCellTypeEnum.DATE:
      return {
        kind: 'ordered',
        value: cell
      }
    case SurveyCellTypeEnum.SELECT:
    case SurveyCellTypeEnum.RADIO:
      return {
        kind: 'keys',
        value: [toText(cell)]
      }
    case SurveyCellTypeEnum.CHECKBOX:
      return {
        kind: 'keys',
        value: asKeys(cell)
      }
    default:
      return {
        kind: 'text',
        value: cell,
        format: SURVEY_BLANK_TYPES.includes(question.type) ? axis.format : null
      }
  }
}

/** 按左值形态比较 */
function compareOperand(
  question: SurveyQuestion,
  operand: Operand,
  { op, value }: SurveyLogicCondition
): boolean {
  const items: unknown[] = Array.isArray(value) ? value : [value]
  switch (operand.kind) {
    case 'number': {
      const numbers = items.map(parseNumber).filter((item): item is number => item !== null)
      return compareOrdered(operand.value, numbers, op)
    }
    case 'ordered':
      return compareOrdered(operand.value, toTexts(null, items), op)
    case 'text': {
      const texts = items.map((item) => normalizeFormatText(operand.format, toText(item)))
      return compareText(operand.value, toTexts(question.type, texts), op)
    }
    case 'keys':
      return compareKeys(operand.value, toTexts(null, items), op)
    case 'path':
      return comparePath(operand.value, toTexts(null, items), op)
    default:
      return false
  }
}

/** 比较值转文本，空值忽略；手机号等按题型归一化，与答案写法保持一致 */
function toTexts(type: string | null, items: unknown[]): string[] {
  return items
    .map((item) => normalizeAnswerText(type, toText(item)))
    .filter((text): text is string => text !== null)
}

/** 比较数值、日期、时间 */
function compareOrdered<T extends number | string>(actual: T, values: T[], op: string): boolean {
  if (values.length === 0) {
    return false
  }
  const [first, second] = values
  switch (op) {
    case SurveyLogicOperatorEnum.EQ:
      return actual === first
    case SurveyLogicOperatorEnum.NE:
      return actual !== first
    case SurveyLogicOperatorEnum.IN:
      return values.includes(actual)
    case SurveyLogicOperatorEnum.NOT_IN:
      return !values.includes(actual)
    case SurveyLogicOperatorEnum.GT:
      return actual > first
    case SurveyLogicOperatorEnum.GTE:
      return actual >= first
    case SurveyLogicOperatorEnum.LT:
      return actual < first
    case SurveyLogicOperatorEnum.LTE:
      return actual <= first
    case SurveyLogicOperatorEnum.BETWEEN:
      return values.length === 2 && actual >= first && actual <= second
    default:
      return false
  }
}

/** 比较文本 */
function compareText(actual: string, values: string[], op: string): boolean {
  if (values.length === 0) {
    return false
  }
  switch (op) {
    case SurveyLogicOperatorEnum.EQ:
      return actual === values[0]
    case SurveyLogicOperatorEnum.NE:
      return actual !== values[0]
    case SurveyLogicOperatorEnum.IN:
      return values.includes(actual)
    case SurveyLogicOperatorEnum.NOT_IN:
      return !values.includes(actual)
    case SurveyLogicOperatorEnum.CONTAINS:
      return values.every((value) => actual.includes(value))
    case SurveyLogicOperatorEnum.NOT_CONTAINS:
      return !values.every((value) => actual.includes(value))
    default:
      return false
  }
}

/** 比较选项集合 */
function compareKeys(actual: string[], values: string[], op: string): boolean {
  if (values.length === 0) {
    return false
  }
  switch (op) {
    case SurveyLogicOperatorEnum.EQ:
      return isSameKeys(actual, values)
    case SurveyLogicOperatorEnum.NE:
      return !isSameKeys(actual, values)
    case SurveyLogicOperatorEnum.IN:
      return values.some((value) => actual.includes(value))
    case SurveyLogicOperatorEnum.NOT_IN:
      return !values.some((value) => actual.includes(value))
    case SurveyLogicOperatorEnum.CONTAINS:
      return values.every((value) => actual.includes(value))
    case SurveyLogicOperatorEnum.NOT_CONTAINS:
      return !values.every((value) => actual.includes(value))
    default:
      return false
  }
}

/** 比较级联：相等与属于只看末级，包含看整条路径；比较值写成路径时 eq 取其末级 */
function comparePath(actual: string[], values: string[], op: string): boolean {
  if (values.length === 0) {
    return false
  }
  const last = actual[actual.length - 1]
  switch (op) {
    case SurveyLogicOperatorEnum.EQ:
      return last === values[values.length - 1]
    case SurveyLogicOperatorEnum.NE:
      return last !== values[values.length - 1]
    case SurveyLogicOperatorEnum.IN:
      return values.includes(last)
    case SurveyLogicOperatorEnum.NOT_IN:
      return !values.includes(last)
    case SurveyLogicOperatorEnum.CONTAINS:
      return values.every((value) => actual.includes(value))
    case SurveyLogicOperatorEnum.NOT_CONTAINS:
      return !values.every((value) => actual.includes(value))
    default:
      return false
  }
}

/** 获取条件值可取的选项或矩阵列 Key；条件值不是 Key 时返回 null */
export function getConditionValueKeys(
  question: SurveyQuestion,
  columnKey?: string
): string[] | null {
  if (isChoiceType(question.type)) {
    return getKeys(question.options)
  }
  switch (question.type) {
    case SurveyQuestionTypeEnum.CASCADER:
      return getNestedKeys(question.options)
    case SurveyQuestionTypeEnum.MATRIX_RADIO:
    case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
      return getKeys(question.cols)
    case SurveyQuestionTypeEnum.MATRIX_SELECT:
    case SurveyQuestionTypeEnum.MATRIX_MIXED: {
      const col = findByKey(question.cols, columnKey)
      return col && SURVEY_CHOICE_CELL_TYPES.includes(getCellType(question, col))
        ? getKeys(getCellOptions(question, col))
        : null
    }
    default:
      return null
  }
}

// ========== 公式 ==========

/** 公式中的题目引用 */
export interface SurveyFormulaReference {
  questionKey: string // 题目 Key
  subKeys: string[] // 行、列、填空项、选项或子题 Key，最多两级
  aggregated: boolean // 是否直接作为聚合函数的参数
}

/** 语法节点；text 为数字文本、引用、运算符或函数名 */
interface FormulaNode {
  type: 'number' | 'reference' | 'negate' | 'symbol' | 'function'
  text: string
  args: FormulaNode[]
}

/** 公式语法错误，message 为可展示的原因 */
class FormulaSyntaxError extends Error {}

/** 词法分析 */
function tokenize(expression: string): FormulaNode[] {
  const text = expression.replace(/[ \t\r\n]+$/, '')
  if (!text) {
    throw new FormulaSyntaxError('公式不能为空')
  }
  if (text.length > FORMULA_MAX_LENGTH) {
    throw new FormulaSyntaxError(`公式不能超过 ${FORMULA_MAX_LENGTH} 个字符`)
  }
  const pattern = new RegExp(FORMULA_TOKEN_SOURCE, 'y')
  const tokens: FormulaNode[] = []
  let index = 0
  while (index < text.length) {
    pattern.lastIndex = index
    const match = pattern.exec(text)
    if (!match) {
      throw new FormulaSyntaxError(`第 ${index + 1} 个字符附近无法识别`)
    }
    const [, number, reference, name, symbol] = match
    if (number !== undefined) {
      tokens.push({ type: 'number', text: number, args: [] })
    } else if (reference !== undefined) {
      tokens.push({ type: 'reference', text: reference, args: [] })
    } else if (name !== undefined) {
      if (!SURVEY_FORMULA_FUNCTIONS.includes(name)) {
        throw new FormulaSyntaxError(`不支持函数 ${name}`)
      }
      tokens.push({ type: 'function', text: name, args: [] })
    } else {
      tokens.push({ type: 'symbol', text: symbol, args: [] })
    }
    index = pattern.lastIndex
  }
  return tokens
}

/** 递归下降解析，只认四则运算、括号、5 个函数与题目引用 */
function parseFormula(expression: string): FormulaNode {
  const tokens = tokenize(expression)
  let position = 0
  let depth = 0

  const peekSymbol = () => (tokens[position]?.type === 'symbol' ? tokens[position].text : undefined)

  const next = (): FormulaNode => {
    if (position >= tokens.length) {
      throw new FormulaSyntaxError('公式不完整')
    }
    return tokens[position++]
  }

  const expect = (symbol: string) => {
    if (peekSymbol() !== symbol) {
      throw new FormulaSyntaxError(`缺少「${symbol}」`)
    }
    next()
  }

  const parseExpression = (): FormulaNode => {
    if (++depth > FORMULA_MAX_DEPTH) {
      throw new FormulaSyntaxError('括号嵌套过深')
    }
    let left = parseTerm()
    while (peekSymbol() === '+' || peekSymbol() === '-') {
      const { text } = next()
      left = { type: 'symbol', text, args: [left, parseTerm()] }
    }
    depth--
    return left
  }

  const parseTerm = (): FormulaNode => {
    let left = parseFactor()
    while (peekSymbol() === '*' || peekSymbol() === '/') {
      const { text } = next()
      left = { type: 'symbol', text, args: [left, parseFactor()] }
    }
    return left
  }

  const parseFactor = (): FormulaNode => {
    let negative = false
    while (peekSymbol() === '-') {
      next()
      negative = !negative
    }
    const node = parsePrimary()
    return negative ? { type: 'negate', text: '-', args: [node] } : node
  }

  const parsePrimary = (): FormulaNode => {
    const token = next()
    if (token.type === 'number' || token.type === 'reference') {
      return token
    }
    if (token.type === 'function') {
      return parseFunction(token.text)
    }
    if (token.text === '(') {
      const node = parseExpression()
      expect(')')
      return node
    }
    throw new FormulaSyntaxError(`「${token.text}」位置不正确`)
  }

  const parseFunction = (name: string): FormulaNode => {
    expect('(')
    const args = [parseExpression()]
    while (peekSymbol() === ',') {
      next()
      args.push(parseExpression())
    }
    expect(')')
    if (
      name === 'ROUND' &&
      (args.length > 2 ||
        (args.length === 2 && !(args[1].type === 'number' && /^[0-4]$/.test(args[1].text))))
    ) {
      throw new FormulaSyntaxError('ROUND 的小数位数须为 0 到 4 的整数')
    }
    return {
      type: 'function',
      text: name,
      args
    }
  }

  const root = parseExpression()
  if (position < tokens.length) {
    throw new FormulaSyntaxError(`「${tokens[position].text}」位置不正确`)
  }
  return root
}

/** 拆分引用文本 */
function toReference(text: string, aggregated: boolean): SurveyFormulaReference {
  const [questionKey, ...subKeys] = text.split('.')
  return {
    questionKey,
    subKeys,
    aggregated
  }
}

/** 收集语法树中的引用 */
function collectReferences(node: FormulaNode, aggregated = false): SurveyFormulaReference[] {
  if (node.type === 'reference') {
    return [toReference(node.text, aggregated)]
  }
  const aggregate = node.type === 'function' && node.text !== 'ROUND'
  return node.args.flatMap((arg) => collectReferences(arg, aggregate))
}

/** 校验公式语法，返回错误原因；合法时返回 null */
export function validateFormulaSyntax(expression: string): string | null {
  try {
    parseFormula(expression)
    return null
  } catch (error) {
    return (error as Error).message
  }
}

/** 提取公式中的引用，按出现顺序、不去重；语法错误时仍按引用写法提取，此时不区分是否在聚合函数内 */
export function parseFormulaReferences(expression: string): SurveyFormulaReference[] {
  try {
    return collectReferences(parseFormula(expression))
  } catch {
    const matches = expression.matchAll(new RegExp(FORMULA_REFERENCE_SOURCE, 'g'))
    return Array.from(matches, (match) => toReference(match[1], false))
  }
}

/**
 * 替换公式引用中的 Key；题目不在对应关系中的整处引用保持原样
 *
 * @param expression 公式
 * @param questionKeys 题目 Key 的新旧对应
 * @param subKeys 行、列、填空项、选项、子题 Key 的新旧对应
 */
export function remapFormula(
  expression: string,
  questionKeys: Map<string, string>,
  subKeys: Map<string, string>
): string {
  return expression.replace(new RegExp(FORMULA_REFERENCE_SOURCE, 'g'), (match, text: string) => {
    const [questionKey, ...keys] = text.split('.')
    const nextKey = questionKeys.get(questionKey)
    return nextKey
      ? `{${[nextKey, ...keys.map((key) => subKeys.get(key) ?? key)].join('.')}}`
      : match
  })
}

/** 引用是否为只能放在聚合函数内的列 */
export function isListReference(question: SurveyQuestion): boolean {
  return (
    question.type === SurveyQuestionTypeEnum.MATRIX_AUTO ||
    question.type === SurveyQuestionTypeEnum.SUBFORM
  )
}

/** 引用能否取到数值：题型支持、层级正确，且行、列、填空项存在并为数值类型 */
export function isNumberReference(question: SurveyQuestion, subKeys: string[]): boolean {
  const type = question.type
  if (SURVEY_NUMBER_TYPES.includes(type) || type === SurveyQuestionTypeEnum.FORMULA) {
    return subKeys.length === 0
  }
  const isNumberAxis = (axis?: SurveyAxis) =>
    !!axis && getCellType(question, axis) === SurveyCellTypeEnum.NUMBER
  if (
    type === SurveyQuestionTypeEnum.MATRIX_NUMBER ||
    type === SurveyQuestionTypeEnum.MATRIX_MIXED
  ) {
    return (
      subKeys.length === 2 &&
      !!findByKey(question.rows, subKeys[0]) &&
      isNumberAxis(findByKey(question.cols, subKeys[1]))
    )
  }
  if (subKeys.length !== 1) {
    return false
  }
  const [subKey] = subKeys
  switch (type) {
    case SurveyQuestionTypeEnum.MATRIX_SCALE:
    case SurveyQuestionTypeEnum.MATRIX_RATE:
    case SurveyQuestionTypeEnum.MATRIX_SLIDER:
      return !!findByKey(question.rows, subKey)
    case SurveyQuestionTypeEnum.PROPORTION:
      return !!findByKey(question.options, subKey)
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK:
      return isNumberAxis(findByKey(question.blanks, subKey))
    case SurveyQuestionTypeEnum.MATRIX_AUTO:
      return isNumberAxis(findByKey(question.cols, subKey))
    case SurveyQuestionTypeEnum.SUBFORM:
      return findByKey(question.children, subKey)?.type === SurveyQuestionTypeEnum.INPUT_NUMBER
    default:
      return false
  }
}

/**
 * 计算公式
 *
 * @param expression 公式
 * @param precision 结果小数位数，0 至 4
 * @param schema 问卷内容
 * @param answers 可见题的答案，隐藏题不应传入
 * @returns 十进制字符串；语法错误、除零、引用全部未答或超出可存范围时返回 null
 */
export function evaluateFormula(
  expression: string,
  precision: number | undefined,
  schema: SurveySchema,
  answers: SurveyAnswers
): string | null {
  return evaluateFormulaWith(
    expression,
    precision ?? DEFAULT_FORMULA_PRECISION,
    getQuestionMap(schema),
    answers
  )
}

/**
 * 按题目 Map 计算公式，供逻辑引擎逐题调用
 *
 * @param storedValue 服务端已存的公式值，仅在来源题不在题目 Map 中时采用
 */
export function evaluateFormulaWith(
  expression: string,
  precision: number,
  questionMap: Map<string, SurveyQuestion>,
  answers: SurveyAnswers,
  storedValue?: unknown
): string | null {
  let root: FormulaNode
  try {
    root = parseFormula(expression)
  } catch {
    // 发布体检会拦截语法错误，这里按空结果处理，不影响其他题
    return null
  }

  /** 取引用的数值，未答返回空数组；自增矩阵、子表单的列返回各行的值 */
  const getValues = ({ questionKey, subKeys }: SurveyFormulaReference): number[] => {
    const question = questionMap.get(questionKey)
    const answer = readKey(answers, questionKey) ?? null
    if (!question || answer === null || !isNumberReference(question, subKeys)) {
      return []
    }
    const items = isListReference(question) ? asList(answer) : [answer]
    return items
      .map((item) =>
        getScoreAnswerValue(subKeys.reduce((value, key) => readKey(asMap(value), key), item))
      )
      .filter((value): value is number => value !== null)
  }

  /** 计算节点，任一操作数为空则结果为空 */
  const evaluateNode = (node: FormulaNode): number | null => {
    switch (node.type) {
      case 'number':
        return Number(node.text)
      case 'reference': {
        const reference = toReference(node.text, false)
        const question = questionMap.get(reference.questionKey)
        if (question && isListReference(question)) {
          return null
        }
        return getValues(reference)[0] ?? 0
      }
      case 'negate': {
        const value = evaluateNode(node.args[0])
        return value === null ? null : -value
      }
      case 'symbol':
        return calculate(node.text, evaluateNode(node.args[0]), evaluateNode(node.args[1]))
      default:
        return evaluateFunction(node)
    }
  }

  /** 计算函数；直接引用的参数未答时跳过，算式参数按普通算术求值 */
  const evaluateFunction = (node: FormulaNode): number | null => {
    if (node.text === 'ROUND') {
      const value = evaluateNode(node.args[0])
      return value === null ? null : roundNumber(value, Number(node.args[1]?.text ?? 0))
    }
    const values: number[] = []
    for (const arg of node.args) {
      if (arg.type === 'reference') {
        values.push(...getValues(toReference(arg.text, true)))
        continue
      }
      const value = evaluateNode(arg)
      if (value === null) {
        return null
      }
      values.push(value)
    }
    if (node.text === 'SUM') {
      return values.reduce(addNumber, 0)
    }
    if (values.length === 0) {
      return null
    }
    switch (node.text) {
      case 'MIN':
        return Math.min(...values)
      case 'MAX':
        return Math.max(...values)
      default:
        return divideNumber(values.reduce(addNumber, 0), values.length)
    }
  }

  const references = collectReferences(root)
  // 来源题被权限裁剪时不等于未答，局部重算会得到错误结果
  if (references.some(({ questionKey }) => !questionMap.has(questionKey))) {
    const stored = parseNumber(storedValue)
    return stored === null ? null : toNumberText(stored)
  }
  if (references.length > 0 && references.every((reference) => getValues(reference).length === 0)) {
    return null
  }
  const value = evaluateNode(root)
  if (value === null) {
    return null
  }
  const rounded = roundNumber(value, Math.max(0, Math.min(SURVEY_NUMBER_MAX_SCALE, precision)))
  return isStorableNumber(rounded) ? toNumberText(rounded) : null
}

/** 四则运算 */
function calculate(operator: string, left: number | null, right: number | null): number | null {
  if (left === null || right === null) {
    return null
  }
  switch (operator) {
    case '+':
      return addNumber(left, right)
    case '-':
      return addNumber(left, -right)
    case '*':
      return multiplyNumber(left, right)
    default:
      return divideNumber(left, right)
  }
}

// ========== 逻辑求值 ==========

/** 是否为由触发题执行的动作 */
export function isFlowAction(action: string): boolean {
  return (
    action === SurveyLogicActionEnum.JUMP ||
    action === SurveyLogicActionEnum.FINISH_VALID ||
    action === SurveyLogicActionEnum.FINISH_SCREEN
  )
}

/** 获取触发题的题序；没有指定时取最靠后的条件题，不存在时返回 undefined */
export function getAnchorIndex(
  rule: SurveyLogicRule,
  orderMap: Map<string, number>
): number | undefined {
  if (rule.anchor) {
    return orderMap.get(rule.anchor)
  }
  const indexes = (rule.conditions ?? [])
    .map((condition) => orderMap.get(condition.questionKey))
    .filter((index): index is number => index !== undefined)
  return indexes.length > 0 ? Math.max(...indexes) : undefined
}

/** 追加到分组 */
function addToGroup<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const group = map.get(key)
  if (group) {
    group.push(value)
  } else {
    map.set(key, [value])
  }
}

/**
 * 逻辑求值：按题序一次遍历，求出可见题、有效选项、公式值与提前结束
 *
 * @param schema 问卷内容
 * @param answers 原始答案，不会被修改
 */
export function evaluateLogic(schema: SurveySchema, answers: SurveyAnswers): SurveyEvaluateResult {
  const result: SurveyEvaluateResult = {
    visibleKeys: [],
    options: {},
    rows: {},
    finish: null,
    finishKey: null,
    formulas: {}
  }
  const questions = schema.questions ?? []
  const questionMap = getQuestionMap(schema)
  const orderMap = getQuestionOrderMap(questions)
  // 1. 规则按目标题、触发题建索引
  const showMap = new Map<string, SurveyLogicRule[]>()
  const carryMap = new Map<string, SurveyLogicRule[]>()
  const flowMap = new Map<number, SurveyLogicRule[]>()
  for (const rule of schema.logicRules ?? []) {
    if (rule.action === SurveyLogicActionEnum.SHOW) {
      rule.targets?.forEach((target) => addToGroup(showMap, target, rule))
    } else if (rule.action === SurveyLogicActionEnum.SHOW_OPTIONS) {
      addToGroup(carryMap, rule.targetQuestionKey ?? '', rule)
    } else if (isFlowAction(rule.action)) {
      const anchorIndex = getAnchorIndex(rule, orderMap)
      if (anchorIndex !== undefined) {
        addToGroup(flowMap, anchorIndex, rule)
      }
    }
  }
  // 2. 按题序遍历；visibleAnswers 只含已遍历的可见题，条件引用后置题或隐藏题时即视为未答
  const visibleAnswers: SurveyAnswers = {}
  const matches = (rule: SurveyLogicRule) => matchLogicRule(rule, questionMap, visibleAnswers)
  let skipUntil = 0
  for (let i = 0; i < questions.length; i++) {
    const question = questions[i]
    // 2.1 已被 jump 跳过：不可见，也不触发其锚点规则
    if (i < skipUntil) {
      continue
    }
    // 2.2 显示规则：命中任一条即显示
    const shows = showMap.get(question.key)
    if (shows && !shows.some(matches)) {
      continue
    }
    // 2.3 选项关联：没有有效选项或行时不可见
    const carries = carryMap.get(question.key) ?? []
    if (!applyCarryRules(question, carries, questionMap, visibleAnswers, result)) {
      continue
    }
    result.visibleKeys.push(question.key)
    let value: any
    if (question.type === SurveyQuestionTypeEnum.FORMULA) {
      value = evaluateFormulaWith(
        toText(getProp(question, 'expression')),
        getIntProp(question, 'precision', DEFAULT_FORMULA_PRECISION),
        questionMap,
        visibleAnswers,
        readKey(answers, question.key)
      )
      result.formulas[question.key] = value
    } else {
      value = normalizeEvaluated(question, result, answers)
    }
    if (value !== null) {
      visibleAnswers[question.key] = value
    }
    // 2.4 触发规则：只执行首个命中
    const hit = flowMap.get(i)?.find(matches)
    if (!hit) {
      continue
    }
    if (hit.action === SurveyLogicActionEnum.JUMP) {
      const targetIndex = orderMap.get(hit.targets?.[0] ?? '')
      if (targetIndex !== undefined && targetIndex > i) {
        skipUntil = targetIndex
      }
      continue
    }
    result.finish = hit.action === SurveyLogicActionEnum.FINISH_SCREEN ? 'screen' : 'valid'
    result.finishKey = question.key
    break
  }
  return result
}

/** 应用选项关联规则，把有效选项、有效行写入求值结果；返回目标题是否仍有可用的选项或行 */
function applyCarryRules(
  question: SurveyQuestion,
  rules: SurveyLogicRule[],
  questionMap: Map<string, SurveyQuestion>,
  visibleAnswers: SurveyAnswers,
  result: SurveyEvaluateResult
): boolean {
  let options: string[] | undefined
  let rows: string[] | undefined
  for (const rule of rules) {
    if (rule.applyTo === SurveyLogicApplyToEnum.MATRIX_ROWS) {
      const keys = rows ?? getKeys(question.rows)
      rows = filterCarryKeys(keys, rule, questionMap, visibleAnswers, result)
    } else {
      const keys = options ?? getKeys(question.options)
      options = filterCarryKeys(keys, rule, questionMap, visibleAnswers, result)
    }
  }
  if (options?.length === 0 || rows?.length === 0) {
    return false
  }
  if (options) {
    result.options[question.key] = options
  }
  if (rows) {
    result.rows[question.key] = rows
  }
  return true
}

/** 按源题答案过滤目标 Key；不在源题选项中的是固定项，始终保留 */
function filterCarryKeys(
  keys: string[],
  rule: SurveyLogicRule,
  questionMap: Map<string, SurveyQuestion>,
  visibleAnswers: SurveyAnswers,
  result: SurveyEvaluateResult
): string[] {
  const sourceKey = rule.sourceQuestionKey ?? ''
  const sourceKeys = getKeys(questionMap.get(sourceKey)?.options)
  const selected = asKeys(readKey(asMap(readKey(visibleAnswers, sourceKey)), 'keys'))
  let matched = selected
  if (selected.length > 0 && rule.mode === SurveyLogicModeEnum.UNSELECTED) {
    // 只取源题实际展示过的未选项，源题自身也可能受选项关联控制
    const shownKeys = readKey(result.options, sourceKey) ?? sourceKeys
    matched = shownKeys.filter((key) => !selected.includes(key))
  }
  return keys.filter((key) => !sourceKeys.includes(key) || matched.includes(key))
}

// ========== 赋值 ==========

/** 获取赋值规则写入目标题的答案；内容不可用时返回 null */
function getSetValueAnswer(question: SurveyQuestion, value: unknown, current: unknown): any {
  if (question.type === SurveyQuestionTypeEnum.BOOLEAN) {
    // 判断题的第 1、2 个选项依次表示是、否
    const option = typeof value === 'boolean' ? question.options?.[value ? 0 : 1] : undefined
    return option ? normalizeAnswer(question, { keys: [option.key] }) : null
  }
  if (!isChoiceType(question.type)) {
    return normalizeAnswer(question, value)
  }
  // 继续选中的选项保留已填写的补充内容
  const texts = readKey(asMap(current), 'texts')
  return normalizeAnswer(question, { keys: readKey(asMap(value), 'keys'), texts })
}

/**
 * 执行赋值规则：条件由不成立变为成立时写入，由成立变为不成立且需要清空时清空
 *
 * 条件没有变化时不处理，填写人可以继续修改被写入的答案
 *
 * @param schema 问卷内容
 * @param answers 原始答案，不会被修改
 * @param matchedRuleIds 上一次成立的规则编号，新答卷为空
 * @param isWritable 题目是否允许写入，缺省全部允许
 * @returns 处理后的答案，以及当前成立的规则编号；没有变化时返回原答案
 */
export function applySetValueRules(
  schema: SurveySchema,
  answers: SurveyAnswers,
  matchedRuleIds: Set<string> = new Set(),
  isWritable: (question: SurveyQuestion) => boolean = () => true
): { answers: SurveyAnswers; matchedRuleIds: Set<string> } {
  const nextRuleIds = new Set<string>()
  const ruleMap = new Map<string, SurveyLogicRule[]>()
  for (const rule of schema.logicRules ?? []) {
    if (rule.action === SurveyLogicActionEnum.SET_VALUE) {
      addToGroup(ruleMap, rule.targetQuestionKey ?? '', rule)
    }
  }
  if (ruleMap.size === 0) {
    return {
      answers,
      matchedRuleIds: nextRuleIds
    }
  }
  // 条件题都在目标题之前，按题序处理目标题，前面写入的答案即可参与后面规则的判断
  const questionMap = getQuestionMap(schema)
  let current = answers
  let visibleAnswers = getVisibleAnswers(schema, current)
  for (const question of schema.questions) {
    const rules = ruleMap.get(question.key)
    if (!rules) {
      continue
    }
    const matchedRules = rules.filter((rule) => matchLogicRule(rule, questionMap, visibleAnswers))
    matchedRules.forEach((rule) => nextRuleIds.add(rule.id))
    if (!isWritable(question)) {
      continue
    }
    // 先清空再写入；多条规则同时成立时，以靠后的为准
    const previous = readKey(current, question.key)
    let value = previous
    if (
      rules.some(
        (rule) => rule.clearOnUnmatch && matchedRuleIds.has(rule.id) && !nextRuleIds.has(rule.id)
      )
    ) {
      value = undefined
    }
    for (const rule of matchedRules) {
      if (!matchedRuleIds.has(rule.id)) {
        value = getSetValueAnswer(question, rule.setValue, previous) ?? value
      }
    }
    if (value === previous) {
      continue
    }
    current = { ...current, [question.key]: value }
    if (value === undefined) {
      delete current[question.key]
    }
    visibleAnswers = getVisibleAnswers(schema, current)
  }
  return {
    answers: current,
    matchedRuleIds: nextRuleIds
  }
}

/** 获取全部可见题归一化后的答案 */
function getVisibleAnswers(schema: SurveySchema, answers: SurveyAnswers): SurveyAnswers {
  const result = evaluateLogic(schema, answers)
  const visibleAnswers: SurveyAnswers = {}
  for (const question of schema.questions) {
    const value = getVisibleAnswer(question, result, answers)
    if (value !== null) {
      visibleAnswers[question.key] = value
    }
  }
  return visibleAnswers
}

// ========== 文案引用 ==========

/** 替换文案中的引用 */
function replaceTokens(text: string, replacer: (key: string) => string): string {
  return text.replace(new RegExp(PIPING_TOKEN_SOURCE, 'g'), (_, key: string) => replacer(key))
}

/**
 * 替换文案中的引用；单遍替换，答案里的 {{ }} 不会再次解析
 *
 * @param text 文案，可为富文本
 * @param schema 问卷内容
 * @param answers 原始答案
 * @param result 逻辑求值结果，为空时现算
 * @param escape 是否转义 HTML 特殊字符；结果用于 v-html 时必须为 true
 * @param resolveArea 行政码转地区名
 */
export function renderPiping(
  text: string | null | undefined,
  schema: SurveySchema,
  answers: SurveyAnswers,
  result?: SurveyEvaluateResult | null,
  escape = true,
  resolveArea: (code: string) => string | undefined = (code) => code
): string {
  if (!text || !text.includes('{{')) {
    return text ?? ''
  }
  const evaluateResult = result ?? evaluateLogic(schema, answers)
  const questionMap = getQuestionMap(schema)
  return replaceTokens(text, (key) => {
    const question = questionMap.get(key)
    const answer = getVisibleAnswer(question, evaluateResult, answers)
    const value =
      answer === null
        ? ''
        : truncateText(getAnswerText(question!, answer, resolveArea), PIPING_MAX_LENGTH)
    if (!value) {
      return PIPING_PLACEHOLDER
    }
    return escape ? escapeHtml(value) : value
  })
}

/** 提取文案引用的题目 Key，按出现顺序去重 */
export function parsePipingReferences(text?: string | null): string[] {
  const matches = (text ?? '').matchAll(new RegExp(PIPING_TOKEN_SOURCE, 'g'))
  return [...new Set(Array.from(matches, (match) => match[1]))]
}

/** 替换文案引用中的题目 Key，找不到对应关系的保持原样 */
export function remapPiping(text: string, questionKeys: Map<string, string>): string {
  return replaceTokens(text, (key) => `{{${questionKeys.get(key) ?? key}}}`)
}

/** 是否有引用出现在 HTML 标签内部；属性中的答案文本无法只靠转义保证安全，保存时须拒绝 */
export function hasAttributeToken(html?: string | null): boolean {
  if (!html) {
    return false
  }
  let inTag = false
  let quote = ''
  let index = 0
  for (const match of html.matchAll(new RegExp(PIPING_TOKEN_SOURCE, 'g'))) {
    // 从上一个引用之后扫描到当前引用，判断引用处是否仍在标签内
    for (; index < match.index!; index++) {
      const char = html.charAt(index)
      if (!inTag) {
        inTag = char === '<' && /^[a-zA-Z/!{]$/.test(html.charAt(index + 1))
      } else if (quote) {
        quote = char === quote ? '' : quote
      } else if (char === '"' || char === "'") {
        quote = char
      } else if (char === '>') {
        inTag = false
      }
    }
    if (inTag) {
      return true
    }
    index = match.index! + match[0].length
  }
  return false
}

/** 获取归一化答案的文本：选项文案是富文本，须转纯文本；用户输入按字面保留；题型不支持时返回空串 */
function getAnswerText(
  question: SurveyQuestion,
  answer: any,
  resolveArea: (code: string) => string | undefined
): string {
  if (isChoiceType(question.type)) {
    return getChoiceText(question.options, answer)
  }
  switch (question.type) {
    case SurveyQuestionTypeEnum.CASCADER: {
      let options = question.options
      const labels = asKeys(answer.paths).map((key) => {
        const option = findByKey(options, key)
        options = option?.children
        return getOptionLabel(option, toText(readKey(asMap(answer.labels), key)) || key)
      })
      return labels.join('/')
    }
    case SurveyQuestionTypeEnum.ADDRESS: {
      const names = asList(answer.paths).map((code: string) => {
        const name = resolveArea(code)
        return isBlankText(name) ? code : name
      })
      return trimBlank(names.join('/') + toText(answer.detail))
    }
    case SurveyQuestionTypeEnum.DATE_RANGE:
      return `${answer.start} 至 ${answer.end}`
    case SurveyQuestionTypeEnum.BOOKING:
      return formatBooking(answer.date, answer.slot)
    case SurveyQuestionTypeEnum.RATE:
    case SurveyQuestionTypeEnum.NPS:
      return toText(getScoreAnswerValue(answer)) // 只引用分值，不带补充说明
    case SurveyQuestionTypeEnum.USER_SELECT:
    case SurveyQuestionTypeEnum.DEPT_SELECT:
      return asList(answer.names).filter(Boolean).join('、')
    default:
      return getQuestionTypeMeta(question.type)?.pipeable ? trimBlank(toText(answer)) : ''
  }
}

/** 获取选择类答案的文本，补充文本接在选项之后 */
function getChoiceText(options: SurveyOption[] | undefined, answer: any): string {
  const texts = asMap(answer.texts)
  const labels = asMap(answer.labels)
  return asKeys(answer.keys)
    .map((key) => {
      const text = trimBlank(toText(readKey(texts, key)))
      // 动态选项已删除时，使用答案中的文案快照
      const label = getOptionLabel(findByKey(options, key), toText(readKey(labels, key)) || key)
      return label + (text ? `：${text}` : '')
    })
    .join('、')
}

/** 获取选项的纯文本，没有文案时用默认值 */
function getOptionLabel(option: SurveyOption | undefined, defaultLabel: string): string {
  return toPlainText(option?.label) || defaultLabel
}

/** yyyyMMdd 与 HHmm-HHmm 转为 yyyy-MM-dd HH:mm-HH:mm；写法不符时原样拼接 */
function formatBooking(date: string, slot: string): string {
  if (!isBookingDate(date) || !isBookingSlot(slot)) {
    return trimBlank(`${date} ${slot}`)
  }
  const day = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}`
  return `${day} ${slot.slice(0, 2)}:${slot.slice(2, 7)}:${slot.slice(7)}`
}
