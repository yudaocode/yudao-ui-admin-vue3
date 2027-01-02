import type {
  SurveyAnswers,
  SurveyAxis,
  SurveyMemberAnswer,
  SurveyOption,
  SurveyQuestion,
  SurveySchema,
  SurveyScoreConfig
} from '@/api/survey/types'

import type { SurveyNumberRule } from './question'
import type {
  SurveyAnswerError,
  SurveyAnswerErrorCode,
  SurveyEvaluateResult,
  SurveySlot
} from './types'

import {
  addNumber,
  getCodePointLength,
  getDecimalPlaces,
  isBlankText,
  isMultipleOf,
  isPlainObject,
  parseNumber,
  removeBlank,
  toNumberText,
  toPlainText,
  trimBlank
} from '@/utils'
import {
  SurveyCellTypeEnum,
  SurveyOptionQuotaTypeEnum,
  SurveyQuestionTypeEnum,
  SurveyTextFormatEnum
} from '@/utils/constants'
import { isDateString, isEmail, isIdCard, isTime, isUrl } from '@/utils/validator'

import { compareSurveyDate, getDateGranularity, getDateSpanDays, isSurveyDate } from './date'
import { isSurveyPatternMatched } from './pattern'
import {
  findByKey,
  getCellOptions,
  getCellType,
  getIntProp,
  getKeys,
  getNumberProp,
  getNumberRule,
  getProp,
  getQuestionTypeMeta,
  isAnswerable,
  isChoiceType,
  isDynamicOption,
  isFixedMatrixType,
  isMultiChoice,
  isSingleChoice,
  isStorableNumber,
  SURVEY_BLANK_TYPES,
  SURVEY_MAX_DYNAMIC_ROWS,
  SURVEY_MAX_UPLOAD_COUNT,
  SURVEY_MEMBER_TYPES,
  SURVEY_NUMBER_TYPES,
  SURVEY_PROP_QUOTA_FULL_TEXT,
  SURVEY_SCORE_CONFIG_TYPES,
  SURVEY_TEXT_TYPES
} from './question'
import { getQuestionMap } from './schema'

const BYTES_PER_MB = 1048576
const LNG_MAX = 180
const LAT_MAX = 90

export const SURVEY_MAX_SCORE_REASON_LENGTH = 500 // 评分、NPS 补充说明的最大码点数

export const SURVEY_MAX_OTHER_TEXT_LENGTH = 500 // 选项补充内容的最大字数

export const SURVEY_MAX_TEXT_LENGTH = 10000 // 文本题、填空项可设置的最大字数

export const SURVEY_DEFAULT_REASON_PLACEHOLDER = '请填写具体原因' // 未设置追问提示时的占位文案

const MOBILE_PATTERN = /^1[3-9]\d{9}$/ // 问卷手机号题接受全部 13 至 19 号段，比通用规则宽松
const COLOR_PATTERN = /^#[0-9A-F]{6}$/
const BOOKING_DATE_PATTERN = /^\d{8}$/
const BOOKING_SLOT_PATTERN = /^([01]\d|2[0-3])[0-5]\d-([01]\d|2[0-3])[0-5]\d$/

const URL_ORIGIN_PATTERN = /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i // 地址开头的协议与域名

export const SURVEY_DENIED_EXTENSIONS = ['html', 'htm', 'svg', 'js', 'jsp'] // 可在浏览器中执行脚本，不受题目配置影响，一律拒绝

export const SURVEY_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'] // 图片题默认允许的扩展名

const INVALID_FORMAT = '格式不正确'

const INVALID_PATTERN = '内容不符合要求的格式' // 不匹配自定义正则，且题目没有设置提示

const INVALID_OPTION = '包含无效的选项'

const SLOT_ITEM_KEY_SEPARATOR = ':' // 矩阵格、预约时段的名额项 Key 由两段组成
const CROSS_KEY_SEPARATOR = '|' // 交叉配额中两道题、两个选项的分隔符

// ========== 取值 ==========

/** 读取自有属性；题目 Key 可能与 constructor 等原型属性同名 */
export function readKey<T = any>(
  source: Record<string, T> | null | undefined,
  key?: string | null
) {
  return source && key && Object.prototype.hasOwnProperty.call(source, key)
    ? source[key]
    : undefined
}

/** 标量转文本；数字去尾零，对象与数组返回空串 */
export function toText(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }
  if (typeof value === 'boolean') {
    return String(value)
  }
  return toNumberText(value)
}

/** 按对象读取，形态不符时返回空对象 */
export function asMap(value: unknown): Record<string, any> {
  return isPlainObject(value) ? value : {}
}

/** 按数组读取，形态不符时返回空数组 */
export function asList(value: unknown): any[] {
  return Array.isArray(value) ? value : []
}

/** 按 Key 数组读取，去空去重并保持顺序 */
export function asKeys(value: unknown): string[] {
  return [...new Set(asList(value).map(toText))].filter((key) => key !== '')
}

/** 是否为空值：空、空白串，以及元素全部为空的数组或对象 */
export function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return true
  }
  if (typeof value === 'string') {
    return isBlankText(value)
  }
  return typeof value === 'object' && Object.values(value).every(isEmptyValue)
}

/** 补齐时间的秒，便于按字符串比较先后 */
export function padSurveyTime(text: string): string {
  return text.length === 5 ? `${text}:00` : text
}

/** 获取评分、NPS 答案的分值，兼容纯数值与 {value, reason} 两种形态；不是数值时返回 null */
export function getScoreAnswerValue(raw: unknown): number | null {
  return parseNumber(isPlainObject(raw) ? readKey(raw, 'value') : raw)
}

/** 获取评分、NPS 答案的补充说明，已去除首尾空白；没有时返回空串 */
export function getScoreAnswerReason(raw: unknown): string {
  return trimBlank(toText(readKey(asMap(raw), 'reason')))
}

/** 获取评分、NPS 题指定分值的释义与追问设置，未设置时返回空对象 */
export function getScoreConfig(question: SurveyQuestion, value: number | null): SurveyScoreConfig {
  return asMap(readKey(asMap(getProp(question, 'scoreConfigs')), toNumberText(value)))
}

/** 获取题目设置的满额提示文案，没有设置时返回空串 */
export function getQuotaFullText(question: SurveyQuestion): string {
  return trimBlank(toText(getProp(question, SURVEY_PROP_QUOTA_FULL_TEXT)))
}

/** 获取成员、部门答案的展示文本，使用作答时的名称；没有名称时展示编号 */
export function getMemberText(raw: unknown): string {
  const names = asList(readKey(asMap(raw), 'names'))
  return asList(readKey(asMap(raw), 'ids'))
    .map((id, index) => toText(names[index]) || toText(id))
    .filter(Boolean)
    .join('、')
}

// ========== 归一化 ==========

/**
 * 归一化单题答案：统一形态、剔除无效 Key；结果再次归一化保持不变
 *
 * @param question 题目
 * @param value 原始答案
 * @param optionKeys 有效选项 Key，缺省取题目的全部选项
 * @param rowKeys 有效矩阵行 Key，缺省取题目的全部行
 * @returns 归一化后的答案；未答或形态不符时返回 null
 */
export function normalizeAnswer(
  question: SurveyQuestion,
  value: unknown,
  optionKeys?: string[],
  rowKeys?: string[]
): any {
  const type = question.type
  if (!isAnswerable(type) || value === null || value === undefined) {
    return null
  }
  const options = optionKeys ?? getKeys(question.options)
  if (isChoiceType(type)) {
    return normalizeChoice(question, isMultiChoice(question), value, options)
  }
  if (isFixedMatrixType(type)) {
    return normalizeMatrix(question, value, rowKeys ?? getKeys(question.rows))
  }
  switch (type) {
    case SurveyQuestionTypeEnum.INPUT_TEXT:
    case SurveyQuestionTypeEnum.INPUT_TEXTAREA:
    case SurveyQuestionTypeEnum.INPUT_MOBILE:
    case SurveyQuestionTypeEnum.INPUT_EMAIL:
    case SurveyQuestionTypeEnum.INPUT_ID_CARD:
    case SurveyQuestionTypeEnum.COLOR:
    case SurveyQuestionTypeEnum.DATE:
    case SurveyQuestionTypeEnum.TIME:
    case SurveyQuestionTypeEnum.SIGNATURE:
      return normalizeAnswerText(type, value)
    case SurveyQuestionTypeEnum.INPUT_NUMBER:
    case SurveyQuestionTypeEnum.SCALE:
    case SurveyQuestionTypeEnum.SLIDER:
    case SurveyQuestionTypeEnum.FORMULA:
      return parseNumber(value)
    case SurveyQuestionTypeEnum.RATE:
      return normalizeScore(question, normalizeRate(getScoreAnswerValue(value)), value)
    case SurveyQuestionTypeEnum.NPS:
      return normalizeScore(question, getScoreAnswerValue(value), value)
    case SurveyQuestionTypeEnum.CASCADER:
      return normalizeCascader(question, value)
    case SurveyQuestionTypeEnum.ADDRESS:
      return normalizeAddress(question, value)
    case SurveyQuestionTypeEnum.SORT:
      return emptyToNull(asKeys(value).filter((key) => options.includes(key)))
    case SurveyQuestionTypeEnum.PROPORTION:
      return normalizeNumberMap(value, options)
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK:
      return normalizeCells(question, question.blanks, value)
    case SurveyQuestionTypeEnum.DATE_RANGE:
      return normalizeTextPair(value, 'start', 'end')
    case SurveyQuestionTypeEnum.BOOKING:
      return normalizeTextPair(value, 'date', 'slot')
    case SurveyQuestionTypeEnum.MATRIX_AUTO:
      return normalizeRows(value, (row) => normalizeCells(question, question.cols, row))
    case SurveyQuestionTypeEnum.SUBFORM:
      return normalizeRows(value, (row) => normalizeSubformRow(question, row))
    case SurveyQuestionTypeEnum.UPLOAD:
      return normalizeFiles(value)
    case SurveyQuestionTypeEnum.LOCATION:
      return normalizeLocation(value)
    case SurveyQuestionTypeEnum.USER_SELECT:
    case SurveyQuestionTypeEnum.DEPT_SELECT:
      return normalizeMember(value)
    case SurveyQuestionTypeEnum.RANDOM_NUMBER:
      return normalizeAnswerText(type, value)
    default:
      return null
  }
}

/** 归一化文本；手机号、邮箱、身份证、颜色按各自规则统一写法 */
export function normalizeAnswerText(type: string | null, value: unknown): string | null {
  if (typeof value !== 'string' || isBlankText(value)) {
    return null
  }
  switch (type) {
    case SurveyQuestionTypeEnum.INPUT_MOBILE:
      return removeBlank(value).replace(/-/g, '') || null
    case SurveyQuestionTypeEnum.INPUT_EMAIL:
      return trimBlank(value).toLowerCase()
    case SurveyQuestionTypeEnum.INPUT_ID_CARD:
      return removeBlank(value).replace(/x/g, 'X')
    case SurveyQuestionTypeEnum.COLOR:
      return normalizeSurveyColor(value)
    default:
      return value
  }
}

/** 归一化色值：去首尾空白并转为大写，3 位缩写补齐为 6 位；不检查格式 */
export function normalizeSurveyColor(value: string): string {
  return trimBlank(value)
    .toUpperCase()
    .replace(/^#([0-9A-F])([0-9A-F])([0-9A-F])$/, '#$1$1$2$2$3$3')
}

/** 是否为 #RRGGBB 格式的大写色值 */
export function isSurveyColor(value: unknown): value is string {
  return typeof value === 'string' && COLOR_PATTERN.test(value)
}

/** 归一化选项的补充内容；设置了格式时，写法与对应的文本题一致 */
function normalizeOtherText(question: SurveyQuestion, value: unknown): string | null {
  return normalizeFormatText(getProp(question, 'otherFormat'), value)
}

/** 按文本格式归一化文本，写法与对应的文本题一致；格式参见 SurveyTextFormatEnum 枚举，为空时不限制 */
export function normalizeFormatText(format: unknown, value: unknown): string | null {
  switch (format) {
    case SurveyTextFormatEnum.MOBILE:
      return normalizeAnswerText(SurveyQuestionTypeEnum.INPUT_MOBILE, value)
    case SurveyTextFormatEnum.EMAIL:
      return normalizeAnswerText(SurveyQuestionTypeEnum.INPUT_EMAIL, value)
    case SurveyTextFormatEnum.ID_CARD:
      return normalizeAnswerText(SurveyQuestionTypeEnum.INPUT_ID_CARD, value)
    case SurveyTextFormatEnum.NUMBER:
    case SurveyTextFormatEnum.URL:
      return trimBlank(normalizeAnswerText(null, value) ?? '') || null
    default:
      return normalizeAnswerText(null, value)
  }
}

/** 空数组、空对象转 null */
function emptyToNull<T extends object>(value: T): T | null {
  return Object.keys(value).length > 0 ? value : null
}

/** 归一化星级；0 星等同未评，组件清空时会回写 0 */
function normalizeRate(value: unknown): number | null {
  return parseNumber(value) || null
}

/** 归一化评分、NPS：分值开启追问且填写了补充说明时为 {value, reason}，否则为纯数值 */
function normalizeScore(question: SurveyQuestion, value: number | null, raw: unknown) {
  const reason = getScoreAnswerReason(raw)
  return reason && getScoreConfig(question, value).showInput === true ? { value, reason } : value
}

/** 归一化选择类答案 */
function normalizeChoice(
  question: SurveyQuestion,
  multiple: boolean,
  value: unknown,
  optionKeys: string[]
) {
  const selected = asKeys(readKey(asMap(value), 'keys'))
  // 多选按定义顺序排列，单选保留最先选中的一项
  const keys = multiple
    ? orderKeys(selected, optionKeys)
    : selected.filter((key) => optionKeys.includes(key)).slice(0, 1)
  if (keys.length === 0) {
    return null
  }
  const sourceTexts = asMap(readKey(asMap(value), 'texts'))
  const texts: Record<string, string> = {}
  for (const key of keys) {
    const text = normalizeOtherText(question, readKey(sourceTexts, key))
    if (findByKey(question.options, key)?.other === true && text !== null) {
      texts[key] = text
    }
  }
  const labels = isDynamicOption(question)
    ? normalizeLabels(readKey(asMap(value), 'labels'), keys)
    : {}
  return {
    keys,
    ...(emptyToNull(texts) && { texts }),
    ...(emptyToNull(labels) && { labels })
  }
}

/** 整理动态选项的文案快照，只保留选中项；保存答卷时由服务端重新生成 */
function normalizeLabels(value: unknown, keys: string[]): Record<string, string> {
  const source = asMap(value)
  const labels: Record<string, string> = {}
  for (const key of keys) {
    const label = trimBlank(toText(readKey(source, key)))
    if (label) {
      labels[key] = label
    }
  }
  return labels
}

/** 按定义顺序取选中项，同时剔除无效 Key */
function orderKeys(selected: string[], validKeys: string[]): string[] {
  return [...new Set(validKeys)].filter((key) => selected.includes(key))
}

/** 归一化级联，从首个无效层级起截断；外部接口的节点可能已下线，保留完整路径与文案快照，由校验提示重新选择 */
function normalizeCascader(question: SurveyQuestion, value: unknown) {
  const paths: string[] = []
  const dynamic = isDynamicOption(question)
  let options = question.options
  for (const item of asList(readKey(asMap(value), 'paths'))) {
    const key = toText(item)
    const option = findByKey(options, key)
    if (!option && (!dynamic || !key)) {
      break
    }
    paths.push(key)
    options = option?.children
  }
  if (paths.length === 0) {
    return null
  }
  const labels = dynamic ? normalizeLabels(readKey(asMap(value), 'labels'), paths) : {}
  return {
    paths,
    ...(emptyToNull(labels) && { labels })
  }
}

/** 归一化省市区 */
function normalizeAddress(question: SurveyQuestion, value: unknown) {
  const codes = asList(readKey(asMap(value), 'paths')).map(toText)
  const end = codes.indexOf('')
  const paths = end < 0 ? codes : codes.slice(0, end)
  if (paths.length === 0) {
    return null
  }
  const detail = normalizeAnswerText(null, readKey(asMap(value), 'detail'))
  return getProp(question, 'detail') === true && detail !== null ? { paths, detail } : { paths }
}

/** 归一化 Key → 数值 */
function normalizeNumberMap(value: unknown, keys: string[]) {
  const source = asMap(value)
  const result: Record<string, number> = {}
  for (const key of keys) {
    const number = parseNumber(readKey(source, key))
    if (number !== null) {
      result[key] = number
    }
  }
  return emptyToNull(result)
}

/** 归一化成对文本，缺少任意一个视为未答 */
function normalizeTextPair(value: unknown, firstKey: string, secondKey: string) {
  const first = normalizeAnswerText(null, readKey(asMap(value), firstKey))
  const second = normalizeAnswerText(null, readKey(asMap(value), secondKey))
  return first === null || second === null ? null : { [firstKey]: first, [secondKey]: second }
}

/** 归一化固定矩阵 */
function normalizeMatrix(question: SurveyQuestion, value: unknown, rowKeys: string[]) {
  const source = asMap(value)
  const result: Record<string, any> = {}
  for (const rowKey of rowKeys) {
    const row = normalizeMatrixRow(question, readKey(source, rowKey))
    if (row !== null) {
      result[rowKey] = row
    }
  }
  return emptyToNull(result)
}

/** 归一化矩阵的一行 */
function normalizeMatrixRow(question: SurveyQuestion, value: unknown): any {
  switch (question.type) {
    case SurveyQuestionTypeEnum.MATRIX_RADIO: {
      const columnKey = toText(value)
      return getKeys(question.cols).includes(columnKey) ? columnKey : null
    }
    case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
      return emptyToNull(orderKeys(asKeys(value), getKeys(question.cols)))
    case SurveyQuestionTypeEnum.MATRIX_RATE:
      return normalizeRate(value)
    case SurveyQuestionTypeEnum.MATRIX_SCALE:
    case SurveyQuestionTypeEnum.MATRIX_SLIDER:
      return parseNumber(value)
    default:
      return normalizeCells(question, question.cols, value)
  }
}

/** 归一化一行单元格或一组填空项，未答的格不出现 */
function normalizeCells(
  question: SurveyQuestion,
  axes: SurveyAxis[] | undefined,
  value: unknown
): Record<string, any> | null {
  const source = asMap(value)
  const result: Record<string, any> = {}
  for (const axis of axes ?? []) {
    const cell = normalizeCell(question, axis, readKey(source, axis.key))
    if (cell !== null) {
      result[axis.key] = cell
    }
  }
  return emptyToNull(result)
}

/** 归一化单元格、填空项 */
function normalizeCell(question: SurveyQuestion, axis: SurveyAxis, value: unknown): any {
  switch (getCellType(question, axis)) {
    case SurveyCellTypeEnum.NUMBER:
      return parseNumber(value)
    case SurveyCellTypeEnum.SELECT:
    case SurveyCellTypeEnum.RADIO:
      return findByKey(getCellOptions(question, axis), toText(value))?.key ?? null
    case SurveyCellTypeEnum.CHECKBOX:
      return emptyToNull(orderKeys(asKeys(value), getKeys(getCellOptions(question, axis))))
    default:
      return normalizeFormatText(
        SURVEY_BLANK_TYPES.includes(question.type) ? axis.format : null,
        value
      )
  }
}

/** 归一化动态行，空行剔除 */
function normalizeRows(value: unknown, normalizeRow: (row: unknown) => object | null) {
  return emptyToNull(
    asList(value)
      .map(normalizeRow)
      .filter((row) => row !== null)
  )
}

/** 归一化子表单的一行 */
function normalizeSubformRow(question: SurveyQuestion, value: unknown) {
  const result: Record<string, any> = {}
  for (const child of question.children ?? []) {
    const cell = normalizeAnswer(child, readKey(asMap(value), child.key))
    if (cell !== null) {
      result[child.key] = cell
    }
  }
  return emptyToNull(result)
}

/** 归一化文件列表 */
function normalizeFiles(value: unknown) {
  const files = asList(value)
    .map(asMap)
    .filter((file) => normalizeAnswerText(null, file.url) !== null)
    .map((file) => ({
      name: toText(file.name),
      url: file.url as string,
      size: parseNumber(file.size) ?? 0
    }))
  return emptyToNull(files)
}

/** 归一化定位 */
function normalizeLocation(value: unknown) {
  const source = asMap(value)
  const lng = parseNumber(source.lng)
  const lat = parseNumber(source.lat)
  return lng === null || lat === null ? null : { lng, lat, addr: trimBlank(toText(source.addr)) }
}

/** 归一化成员、部门；编号去重并剔除无效值，名称与编号逐个对应，缺少时为空串 */
function normalizeMember(value: unknown): SurveyMemberAnswer | null {
  const names = asList(readKey(asMap(value), 'names'))
  const members = new Map<number, string>()
  asList(readKey(asMap(value), 'ids')).forEach((item, index) => {
    const id = parseNumber(item)
    if (isMemberId(id) && !members.has(id)) {
      members.set(id, toText(names[index]))
    }
  })
  return members.size > 0 ? { ids: [...members.keys()], names: [...members.values()] } : null
}

/** 是否为有效的用户、部门编号 */
function isMemberId(id: number | null): id is number {
  return id !== null && Number.isSafeInteger(id) && id > 0
}

/** 按求值结果中的有效选项与行，归一化单题答案 */
export function normalizeEvaluated(
  question: SurveyQuestion,
  result: Pick<SurveyEvaluateResult, 'options' | 'rows'>,
  answers: SurveyAnswers
): any {
  return normalizeAnswer(
    question,
    readKey(answers, question.key),
    readKey(result.options, question.key),
    readKey(result.rows, question.key)
  )
}

/** 获取可见题归一化后的答案，公式为十进制字符串；不可见或未答返回 null */
export function getVisibleAnswer(
  question: SurveyQuestion | undefined,
  result: SurveyEvaluateResult,
  answers: SurveyAnswers
): any {
  if (!question || !result.visibleKeys.includes(question.key)) {
    return null
  }
  return question.type === SurveyQuestionTypeEnum.FORMULA
    ? (readKey(result.formulas, question.key) ?? null)
    : normalizeEvaluated(question, result, answers)
}

/** 两组 Key 是否为相同集合 */
export function isSameKeys(left: string[], right: string[]): boolean {
  const leftSet = new Set(left)
  const rightSet = new Set(right)
  return leftSet.size === rightSet.size && [...leftSet].every((key) => rightSet.has(key))
}

/**
 * 清洗答案：去掉隐藏题与未答题，剔除无效选项和行，写入公式值
 *
 * 填报时先清洗再校验，避免因选项关联变化而残留的旧选项报错
 *
 * @returns 按题序排列的新答案，再次清洗保持不变
 */
export function cleanAnswers(
  schema: SurveySchema,
  result: SurveyEvaluateResult,
  answers: SurveyAnswers
): SurveyAnswers {
  const questionMap = getQuestionMap(schema)
  const cleaned: SurveyAnswers = {}
  for (const key of result.visibleKeys) {
    const question = questionMap.get(key)!
    const value =
      question.type === SurveyQuestionTypeEnum.FORMULA
        ? parseNumber(readKey(result.formulas, key))
        : normalizeEvaluated(question, result, answers)
    if (value !== null) {
      cleaned[key] = value
    }
  }
  return cleaned
}

// ========== 格式 ==========

/** 是否为问卷可填写的手机号 */
export function isSurveyMobile(text: string): boolean {
  return MOBILE_PATTERN.test(text)
}

/** 文本是否符合指定格式，参见 SurveyTextFormatEnum 枚举；没有设置格式时不限制 */
function isTextFormatMatched(format: unknown, text: string): boolean {
  switch (format) {
    case SurveyTextFormatEnum.MOBILE:
      return isSurveyMobile(text)
    case SurveyTextFormatEnum.EMAIL:
      return isEmail(text)
    case SurveyTextFormatEnum.NUMBER:
      return parseNumber(text) !== null
    case SurveyTextFormatEnum.ID_CARD:
      return isIdCard(text)
    case SurveyTextFormatEnum.URL:
      return isUrl(text)
    default:
      return true
  }
}

/** 是否为预约日期，格式 YYYYMMDD */
export function isBookingDate(text: string): boolean {
  return (
    BOOKING_DATE_PATTERN.test(text) &&
    isDateString(`${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6)}`)
  )
}

/** 是否为预约时段，格式 HHmm-HHmm，结束晚于开始 */
export function isBookingSlot(text: string): boolean {
  return BOOKING_SLOT_PATTERN.test(text) && text.slice(0, 4) < text.slice(5)
}

/**
 * 扩展名是否允许上传
 *
 * @param url 文件地址或文件名
 * @param image 是否图片题
 * @param accept 题目允许的扩展名，可带前导点；为空时图片题取常见图片格式，文件题不限
 */
export function isAcceptedFile(url: string, image: boolean, accept: string[]): boolean {
  const extension = getExtension(url)
  if (SURVEY_DENIED_EXTENSIONS.includes(extension)) {
    return false
  }
  const acceptExtensions = accept
    .map((item) => trimBlank(item).toLowerCase().replace(/^\./, ''))
    .filter(Boolean)
  if (acceptExtensions.length === 0) {
    return !image || SURVEY_IMAGE_EXTENSIONS.includes(extension)
  }
  return acceptExtensions.includes(extension)
}

/** 获取地址路径中的小写扩展名，不把域名后缀当成扩展名；没有时返回空串 */
function getExtension(url: string): string {
  const path = url.replace(URL_ORIGIN_PATTERN, '').split(/[?#]/)[0]
  const name = path.slice(path.lastIndexOf('/') + 1)
  const index = name.lastIndexOf('.')
  return index < 0 ? '' : name.slice(index + 1).toLowerCase()
}

// ========== 校验 ==========

/** 错误所在位置 */
interface AnswerLocation {
  rowKey: string // 行 Key
  columnKey: string // 列 Key
  label: string // 位置文案，拼在题目标题之后
}

type AddAnswerError = (code: SurveyAnswerErrorCode, text: string, location: AnswerLocation) => void

const ROOT: AnswerLocation = { rowKey: '', columnKey: '', label: '' }

/**
 * 校验单题答案
 *
 * 题目必填时，填空、固定矩阵的每一项都必填；题目非必填时，按行、列、填空项自己的必填标记
 *
 * @param question 题目
 * @param prefix 提示前缀，含题号与标题
 * @param raw 原始答案
 * @param optionKeys 有效选项 Key，缺省取题目的全部选项
 * @param rowKeys 有效矩阵行 Key，缺省取题目的全部行
 */
export function validateQuestionAnswer(
  question: SurveyQuestion,
  prefix: string,
  raw: unknown,
  optionKeys?: string[],
  rowKeys?: string[]
): SurveyAnswerError[] {
  const errors: SurveyAnswerError[] = []
  const addError: AddAnswerError = (code, text, { rowKey, columnKey, label }) =>
    errors.push({
      questionKey: question.key,
      rowKey,
      columnKey,
      code,
      message: prefix + label + text
    })
  validateValue(addError, question, raw, ROOT, optionKeys, rowKeys)
  return errors
}

/** 校验题目或子表单子题的值 */
function validateValue(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  location: AnswerLocation,
  optionKeys?: string[],
  rowKeys?: string[]
) {
  const type = question.type
  if (!isAnswerable(type) || type === SurveyQuestionTypeEnum.RANDOM_NUMBER) {
    return
  }
  // 1. 整题未答：必填时只报一条；填空与固定矩阵继续检查各项自己的必填标记
  const unanswered = isUnanswered(type, raw)
  if (unanswered && question.required === true) {
    addError('REQUIRED', '不能为空', location)
    return
  }
  if (isFixedMatrixType(type)) {
    validateMatrix(addError, question, raw, rowKeys ?? getKeys(question.rows), unanswered)
    return
  }
  if (type === SurveyQuestionTypeEnum.MULTI_BLANK || type === SurveyQuestionTypeEnum.HORZ_BLANK) {
    validateCells(addError, question, question.blanks, raw, question.required === true, '', '')
    return
  }
  if (unanswered) {
    return
  }
  // 2. 已答：按题型校验
  const options = optionKeys ?? getKeys(question.options)
  if (isChoiceType(type)) {
    validateChoice(addError, question, raw, options, location)
    return
  }
  if (SURVEY_SCORE_CONFIG_TYPES.includes(type)) {
    validateScore(addError, question, raw, location)
    return
  }
  if (SURVEY_NUMBER_TYPES.includes(type)) {
    validateNumber(addError, getNumberRule(question), raw, location)
    return
  }
  if (SURVEY_TEXT_TYPES.includes(type)) {
    validateText(addError, question, raw, location)
    return
  }
  switch (type) {
    case SurveyQuestionTypeEnum.CASCADER:
      validateCascader(addError, question, raw, location)
      break
    case SurveyQuestionTypeEnum.ADDRESS:
      validateAddress(addError, question, raw, location)
      break
    case SurveyQuestionTypeEnum.SORT:
      validateSort(addError, raw, options, location)
      break
    case SurveyQuestionTypeEnum.PROPORTION:
      validateProportion(addError, raw, options, location)
      break
    case SurveyQuestionTypeEnum.COLOR:
      if (!isSurveyColor(normalizeAnswerText(type, raw))) {
        addError('FORMAT', INVALID_FORMAT, location)
      }
      break
    case SurveyQuestionTypeEnum.DATE:
    case SurveyQuestionTypeEnum.TIME:
      validateDateOrTime(addError, question, raw, location)
      break
    case SurveyQuestionTypeEnum.DATE_RANGE:
      validateDateRange(addError, question, raw, location)
      break
    case SurveyQuestionTypeEnum.MATRIX_AUTO:
    case SurveyQuestionTypeEnum.SUBFORM:
      validateRows(addError, question, raw)
      break
    case SurveyQuestionTypeEnum.BOOKING:
      if (!isBookingDate(toText(asMap(raw).date)) || !isBookingSlot(toText(asMap(raw).slot))) {
        addError('FORMAT', `预约时段${INVALID_FORMAT}`, location)
      }
      break
    case SurveyQuestionTypeEnum.UPLOAD:
      validateFiles(addError, question, raw, location)
      break
    case SurveyQuestionTypeEnum.SIGNATURE:
      if (typeof raw !== 'string' || !isUrl(raw) || !isAcceptedFile(raw, true, [])) {
        addError('FILE', '签名图片地址不正确', location)
      }
      break
    case SurveyQuestionTypeEnum.LOCATION:
      validateLocation(addError, raw, location)
      break
    case SurveyQuestionTypeEnum.USER_SELECT:
    case SurveyQuestionTypeEnum.DEPT_SELECT:
      validateMember(addError, question, raw, location)
      break
  }
}

/** 是否未答；选择类只看选中项，级联只看路径，成员、部门只看编号，评分、NPS 只看分值，星级 0 分等同未评 */
function isUnanswered(type: string, raw: unknown): boolean {
  if (isPlainObject(raw) && SURVEY_SCORE_CONFIG_TYPES.includes(type)) {
    return isUnanswered(type, readKey(raw, 'value'))
  }
  if (isPlainObject(raw) && isChoiceType(type)) {
    return isEmptyValue(readKey(raw, 'keys'))
  }
  if (isPlainObject(raw) && SURVEY_MEMBER_TYPES.includes(type)) {
    return isEmptyValue(readKey(raw, 'ids'))
  }
  if (
    isPlainObject(raw) &&
    (type === SurveyQuestionTypeEnum.CASCADER || type === SurveyQuestionTypeEnum.ADDRESS)
  ) {
    return isEmptyValue(readKey(raw, 'paths'))
  }
  return isEmptyValue(raw) || (type === SurveyQuestionTypeEnum.RATE && isZero(raw))
}

/** 是否为数值 0 */
function isZero(raw: unknown): boolean {
  return parseNumber(raw) === 0
}

/** 是否含有已填写但不在有效范围内的 Key */
function hasUnknownKey(source: Record<string, any>, validKeys: string[]): boolean {
  return Object.entries(source).some(
    ([key, value]) => !isEmptyValue(value) && !validKeys.includes(key)
  )
}

/** 是否全部为有效 Key */
function containsAll(validKeys: string[], keys: string[]): boolean {
  return keys.every((key) => validKeys.includes(key))
}

/** 获取行、列的展示名称 */
function getAxisLabel(axis: SurveyAxis): string {
  return toPlainText(axis.label) || axis.key
}

/** 获取填空项的展示名称，没有名称时按序号返回，例如「第 2 空」 */
export function getBlankLabel(blank: SurveyAxis, index: number): string {
  return toPlainText(blank.label) || `第 ${index + 1} 空`
}

/** 校验文本 */
function validateText(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  location: AnswerLocation
) {
  const text = normalizeAnswerText(question.type, raw)
  if (text === null || !isValidText(question, text)) {
    addError('FORMAT', INVALID_FORMAT, location)
    return
  }
  // 自定义正则只用于单行、多行文本
  const isPlainText =
    question.type === SurveyQuestionTypeEnum.INPUT_TEXT ||
    question.type === SurveyQuestionTypeEnum.INPUT_TEXTAREA
  if (isPlainText && !isSurveyPatternMatched(toText(getProp(question, 'pattern')), text)) {
    const message = trimBlank(toText(getProp(question, 'patternMessage')))
    addError('FORMAT', message || INVALID_PATTERN, location)
    return
  }
  const length = getCodePointLength(text)
  const minLength = getIntProp(question, 'minLength', 0)
  const maxLength = getIntProp(question, 'maxLength', 0)
  if (length < minLength) {
    addError('LENGTH', `至少输入 ${minLength} 个字`, location)
  } else if (maxLength > 0 && length > maxLength) {
    addError('LENGTH', `最多输入 ${maxLength} 个字`, location)
  }
}

/** 文本格式是否正确 */
function isValidText(question: SurveyQuestion, text: string): boolean {
  switch (question.type) {
    case SurveyQuestionTypeEnum.INPUT_MOBILE:
      return isSurveyMobile(text)
    case SurveyQuestionTypeEnum.INPUT_EMAIL:
      return isEmail(text)
    case SurveyQuestionTypeEnum.INPUT_ID_CARD:
      return isIdCard(text)
    default:
      return getProp(question, 'format') !== SurveyTextFormatEnum.URL || isUrl(text)
  }
}

/** 校验数值 */
function validateNumber(
  addError: AddAnswerError,
  rule: SurveyNumberRule,
  raw: unknown,
  location: AnswerLocation
) {
  const number = parseNumber(raw)
  if (number === null) {
    addError('FORMAT', INVALID_FORMAT, location)
  } else if (!isStorableNumber(number)) {
    addError('RANGE', '数值超出范围', location)
  } else if (rule.min !== null && number < rule.min) {
    addError('RANGE', `不能小于 ${toNumberText(rule.min)}`, location)
  } else if (rule.max !== null && number > rule.max) {
    addError('RANGE', `不能大于 ${toNumberText(rule.max)}`, location)
  } else if (rule.step !== null) {
    if (!isMultipleOf(addNumber(number, -rule.stepBase), rule.step)) {
      addError('FORMAT', `取值不符合步长 ${toNumberText(rule.step)}`, location)
    }
  } else if (getDecimalPlaces(number) > rule.scale) {
    const text = rule.scale === 0 ? '只能填写整数' : `最多保留 ${rule.scale} 位小数`
    addError('FORMAT', text, location)
  }
}

/** 校验评分、NPS 的分值，以及该分值开启追问时的补充说明 */
function validateScore(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  location: AnswerLocation
) {
  // 1. 校验分值
  const rawValue = isPlainObject(raw) ? readKey(raw, 'value') : raw
  validateNumber(addError, getNumberRule(question), rawValue, location)
  // 2. 校验补充说明；分值未开启追问时，多余的内容由归一化丢弃
  const config = getScoreConfig(question, getScoreAnswerValue(raw))
  if (config.showInput !== true) {
    return
  }
  const reason = getScoreAnswerReason(raw)
  if (!reason) {
    if (config.required === true) {
      addError('REQUIRED', '请填写补充说明', location)
    }
  } else if (getCodePointLength(reason) > SURVEY_MAX_SCORE_REASON_LENGTH) {
    addError('LENGTH', `补充说明最多输入 ${SURVEY_MAX_SCORE_REASON_LENGTH} 个字`, location)
  }
}

/** 校验选择类答案 */
function validateChoice(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  options: string[],
  location: AnswerLocation
) {
  const keys = asKeys(readKey(asMap(raw), 'keys'))
  // 选项与数量正确后，才检查补充内容，避免同时出现多条提示
  if (validateSelection(addError, question, keys, options, location)) {
    validateOtherTexts(addError, question, keys, asMap(readKey(asMap(raw), 'texts')), location)
  }
}

/** 校验选中的选项与数量，返回是否正确 */
function validateSelection(
  addError: AddAnswerError,
  question: SurveyQuestion,
  keys: string[],
  options: string[],
  location: AnswerLocation
): boolean {
  if (keys.length === 0) {
    addError('FORMAT', INVALID_FORMAT, location)
    return false
  }
  if (!containsAll(options, keys)) {
    addError('OPTION', INVALID_OPTION, location)
    return false
  }
  if (isSingleChoice(question)) {
    if (keys.length > 1) {
      addError('COUNT', '只能选择 1 项', location)
      return false
    }
    return true
  }
  // 互斥项只能单独选择，且不受最少选择数限制
  if (question.options?.some((option) => option.exclusive === true && keys.includes(option.key))) {
    if (keys.length > 1) {
      addError('OPTION', '互斥选项不能与其他选项同时选择', location)
      return false
    }
    return true
  }
  // 选项关联可能让有效选项少于最少选择数，此时全选即可
  const minSelect = Math.min(getIntProp(question, 'minSelect', 0), options.length)
  const maxSelect = getIntProp(question, 'maxSelect', 0)
  if (keys.length < minSelect) {
    addError('COUNT', `至少选择 ${minSelect} 项`, location)
    return false
  }
  if (maxSelect > 0 && keys.length > maxSelect) {
    addError('COUNT', `最多选择 ${maxSelect} 项`, location)
    return false
  }
  return true
}

/** 校验选中选项的补充内容，只报首个错误；没有设置 otherRequired 时可以不填 */
function validateOtherTexts(
  addError: AddAnswerError,
  question: SurveyQuestion,
  keys: string[],
  texts: Record<string, any>,
  location: AnswerLocation
) {
  const minLength = getIntProp(question, 'otherMinLength', 0)
  const maxLength = getIntProp(question, 'otherMaxLength', 0)
  for (const key of keys) {
    if (findByKey(question.options, key)?.other !== true) {
      continue
    }
    const text = normalizeOtherText(question, readKey(texts, key))
    if (text === null) {
      if (getProp(question, 'otherRequired') === true) {
        addError('REQUIRED', '请填写补充说明', location)
        return
      }
      continue
    }
    const length = getCodePointLength(text)
    if (!isTextFormatMatched(getProp(question, 'otherFormat'), text)) {
      addError('FORMAT', `补充说明${INVALID_FORMAT}`, location)
      return
    }
    if (length < minLength) {
      addError('LENGTH', `补充说明至少输入 ${minLength} 个字`, location)
      return
    }
    if (maxLength > 0 && length > maxLength) {
      addError('LENGTH', `补充说明最多输入 ${maxLength} 个字`, location)
      return
    }
  }
}

/** 校验级联 */
function validateCascader(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  location: AnswerLocation
) {
  const paths = asList(readKey(asMap(raw), 'paths'))
  if (paths.length === 0) {
    addError('FORMAT', INVALID_FORMAT, location)
    return
  }
  let options: SurveyOption[] | undefined = question.options
  for (const item of paths) {
    const option = findByKey(options, toText(item))
    if (!option) {
      addError('OPTION', INVALID_OPTION, location)
      return
    }
    options = option.children
  }
  if (options?.length) {
    addError('FORMAT', '请选择到最后一级', location)
  }
}

/** 校验省市区；部分地级市没有下级区县，三级地址允许只选到市 */
function validateAddress(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  location: AnswerLocation
) {
  const paths = asList(readKey(asMap(raw), 'paths'))
  const level = getIntProp(question, 'level', 3)
  const valid =
    paths.length <= level &&
    paths.length >= Math.min(level, 2) &&
    paths.every((item) => /^\d{1,12}$/.test(toText(item)))
  if (!valid) {
    addError('FORMAT', INVALID_FORMAT, location)
  }
}

/** 校验排序，须为全部有效选项的排列 */
function validateSort(
  addError: AddAnswerError,
  raw: unknown,
  options: string[],
  location: AnswerLocation
) {
  const items = asList(raw)
  const keys = asKeys(raw)
  if (items.length === 0) {
    addError('FORMAT', INVALID_FORMAT, location)
  } else if (!containsAll(options, keys)) {
    addError('OPTION', INVALID_OPTION, location)
  } else if (items.length !== options.length || keys.length !== options.length) {
    addError('COUNT', '需要对全部选项排序', location)
  }
}

/** 校验比重，合计必须为 100 */
function validateProportion(
  addError: AddAnswerError,
  raw: unknown,
  options: string[],
  location: AnswerLocation
) {
  if (!isPlainObject(raw)) {
    addError('FORMAT', INVALID_FORMAT, location)
    return
  }
  let total = 0
  for (const [key, value] of Object.entries(raw)) {
    if (isEmptyValue(value)) {
      continue
    }
    if (!options.includes(key)) {
      addError('OPTION', INVALID_OPTION, location)
      return
    }
    const number = parseNumber(value)
    if (number === null || number < 0 || getDecimalPlaces(number) > 2) {
      addError('FORMAT', '各项须为不小于 0 且最多 2 位小数的数字', location)
      return
    }
    total = addNumber(total, number)
  }
  if (total !== 100) {
    addError('TOTAL', '各项合计必须等于 100', location)
  }
}

/** 校验日期或时间 */
function validateDateOrTime(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  location: AnswerLocation
) {
  const text = toText(raw)
  const valid =
    question.type === SurveyQuestionTypeEnum.TIME
      ? isTime(text)
      : isSurveyDate(text, getDateGranularity(question))
  if (!valid) {
    addError('FORMAT', INVALID_FORMAT, location)
    return
  }
  validateDateLimits(addError, question, text, text, location)
}

/** 校验日期区间 */
function validateDateRange(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  location: AnswerLocation
) {
  const start = toText(asMap(raw).start)
  const end = toText(asMap(raw).end)
  if (!isDateString(start) || !isDateString(end)) {
    addError('FORMAT', INVALID_FORMAT, location)
  } else if (start > end) {
    addError('RANGE', '开始日期不能晚于结束日期', location)
  } else if (validateDateLimits(addError, question, start, end, location)) {
    const maxSpanDays = getIntProp(question, 'maxSpanDays', 0)
    if (maxSpanDays > 0 && getDateSpanDays(start, end) > maxSpanDays) {
      addError('RANGE', `日期跨度不能超过 ${maxSpanDays} 天`, location)
    }
  }
}

/** 校验 min、max 属性，返回是否在范围内；时间补齐秒后再比较，日期按两者共有的部分比较 */
function validateDateLimits(
  addError: AddAnswerError,
  question: SurveyQuestion,
  start: string,
  end: string,
  location: AnswerLocation
): boolean {
  const pad = question.type === SurveyQuestionTypeEnum.TIME ? padSurveyTime : (text: string) => text
  const min = toText(getProp(question, 'min'))
  const max = toText(getProp(question, 'max'))
  if (min && compareSurveyDate(pad(start), pad(min)) < 0) {
    addError('RANGE', `不能早于 ${min}`, location)
    return false
  }
  if (max && compareSurveyDate(pad(end), pad(max)) > 0) {
    addError('RANGE', `不能晚于 ${max}`, location)
    return false
  }
  return true
}

/** 校验文件，只报首个不合法的文件 */
function validateFiles(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  location: AnswerLocation
) {
  if (!Array.isArray(raw)) {
    addError('FORMAT', INVALID_FORMAT, location)
    return
  }
  const maxCount = Math.min(getIntProp(question, 'maxCount', 1), SURVEY_MAX_UPLOAD_COUNT)
  if (raw.length > maxCount) {
    addError('COUNT', `最多上传 ${maxCount} 个文件`, location)
    return
  }
  for (const file of raw) {
    const error = getFileError(question, asMap(file))
    if (error) {
      addError('FILE', error, location)
      return
    }
  }
}

/** 获取文件的错误原因，合法时返回空串 */
function getFileError(question: SurveyQuestion, file: Record<string, any>): string {
  const url = toText(file.url)
  if (!isUrl(url)) {
    return '文件地址不正确'
  }
  const image = getProp(question, 'uploadKind') === 'image'
  if (!isAcceptedFile(url, image, asKeys(getProp(question, 'accept')))) {
    return '文件类型不支持'
  }
  const size = parseNumber(file.size) ?? 0
  const maxSizeMb = getNumberProp(question, 'maxSizeMb') ?? 0
  if (maxSizeMb > 0 && size > maxSizeMb * BYTES_PER_MB) {
    return `单个文件不能超过 ${toNumberText(maxSizeMb)} MB`
  }
  return ''
}

/** 校验经纬度 */
function validateLocation(addError: AddAnswerError, raw: unknown, location: AnswerLocation) {
  const lng = parseNumber(asMap(raw).lng)
  const lat = parseNumber(asMap(raw).lat)
  if (lng === null || lat === null || Math.abs(lng) > LNG_MAX || Math.abs(lat) > LAT_MAX) {
    addError('FORMAT', INVALID_FORMAT, location)
  }
}

/** 校验成员、部门；是否存在由服务端校验 */
function validateMember(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  location: AnswerLocation
) {
  const ids = asList(readKey(asMap(raw), 'ids')).map(parseNumber)
  if (ids.length === 0 || !ids.every(isMemberId)) {
    addError('FORMAT', INVALID_FORMAT, location)
  } else if (getProp(question, 'multiple') !== true && new Set(ids).size > 1) {
    addError('COUNT', '只能选择 1 项', location)
  }
}

/** 校验固定矩阵 */
function validateMatrix(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  rowKeys: string[],
  unanswered: boolean
) {
  if (!unanswered && !isPlainObject(raw)) {
    addError('FORMAT', INVALID_FORMAT, ROOT)
    return
  }
  const source = asMap(raw)
  if (hasUnknownKey(source, rowKeys)) {
    addError('ROW', '包含无效的行', ROOT)
  }
  for (const row of question.rows ?? []) {
    if (!rowKeys.includes(row.key)) {
      continue
    }
    const value = readKey(source, row.key)
    const required = question.required === true || row.required === true
    const label = getAxisLabel(row)
    const location: AnswerLocation = { rowKey: row.key, columnKey: '', label: `的「${label}」` }
    switch (question.type) {
      case SurveyQuestionTypeEnum.MATRIX_RADIO:
      case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
        validateMatrixChoice(addError, question, value, required, location)
        break
      case SurveyQuestionTypeEnum.MATRIX_SCALE:
      case SurveyQuestionTypeEnum.MATRIX_RATE:
      case SurveyQuestionTypeEnum.MATRIX_SLIDER:
        if (
          !isEmptyValue(value) &&
          !(question.type === SurveyQuestionTypeEnum.MATRIX_RATE && isZero(value))
        ) {
          validateNumber(addError, getNumberRule(question), value, location)
        } else if (required) {
          addError('REQUIRED', '不能为空', location)
        }
        break
      default:
        validateCells(addError, question, question.cols, value, required, row.key, label)
    }
  }
}

/** 校验矩阵单选、多选的一行 */
function validateMatrixChoice(
  addError: AddAnswerError,
  question: SurveyQuestion,
  value: unknown,
  required: boolean,
  location: AnswerLocation
) {
  if (isEmptyValue(value)) {
    if (required) {
      addError('REQUIRED', '不能为空', location)
    }
    return
  }
  const multiple = question.type === SurveyQuestionTypeEnum.MATRIX_CHECKBOX
  if (multiple !== Array.isArray(value)) {
    addError('FORMAT', INVALID_FORMAT, location)
    return
  }
  const keys = multiple ? asKeys(value) : [toText(value)]
  if (!containsAll(getKeys(question.cols), keys)) {
    addError('OPTION', INVALID_OPTION, location)
  }
}

/**
 * 校验一行单元格或一组填空项
 *
 * @param required 是否每格必填；为 false 时按列自己的必填标记
 * @param rowLabel 行文案，填空题为空串
 */
function validateCells(
  addError: AddAnswerError,
  question: SurveyQuestion,
  axes: SurveyAxis[] | undefined,
  raw: unknown,
  required: boolean,
  rowKey: string,
  rowLabel: string
) {
  const rowLocation: AnswerLocation = {
    rowKey,
    columnKey: '',
    label: rowLabel ? `的「${rowLabel}」` : ''
  }
  if (!isEmptyValue(raw) && !isPlainObject(raw)) {
    addError('FORMAT', INVALID_FORMAT, rowLocation)
    return
  }
  const source = asMap(raw)
  if (hasUnknownKey(source, getKeys(axes))) {
    addError('OPTION', '包含无效的列', rowLocation)
  }
  const isBlank = SURVEY_BLANK_TYPES.includes(question.type)
  for (const [index, axis] of (axes ?? []).entries()) {
    const axisLabel = isBlank ? getBlankLabel(axis, index) : getAxisLabel(axis)
    validateCell(addError, question, axis, readKey(source, axis.key), required, {
      rowKey,
      columnKey: axis.key,
      label: `的「${rowLabel ? `${rowLabel} / ` : ''}${axisLabel}」`
    })
  }
}

/** 校验单元格、填空项 */
function validateCell(
  addError: AddAnswerError,
  question: SurveyQuestion,
  axis: SurveyAxis,
  value: unknown,
  required: boolean,
  location: AnswerLocation
) {
  if (isEmptyValue(value)) {
    if (required || axis.required === true) {
      addError('REQUIRED', '不能为空', location)
    }
    return
  }
  switch (getCellType(question, axis)) {
    case SurveyCellTypeEnum.NUMBER:
      validateNumber(addError, getNumberRule(question), value, location)
      break
    case SurveyCellTypeEnum.SELECT:
    case SurveyCellTypeEnum.RADIO:
      if (!findByKey(getCellOptions(question, axis), toText(value))) {
        addError('OPTION', INVALID_OPTION, location)
      }
      break
    case SurveyCellTypeEnum.CHECKBOX:
      if (!Array.isArray(value)) {
        addError('FORMAT', INVALID_FORMAT, location)
      } else if (!containsAll(getKeys(getCellOptions(question, axis)), asKeys(value))) {
        addError('OPTION', INVALID_OPTION, location)
      }
      break
    case SurveyCellTypeEnum.DATE:
      if (!isDateString(toText(value))) {
        addError('FORMAT', INVALID_FORMAT, location)
      }
      break
    default:
      if (typeof value !== 'string') {
        addError('FORMAT', INVALID_FORMAT, location)
      } else if (SURVEY_BLANK_TYPES.includes(question.type)) {
        validateBlankText(addError, axis, value, location)
      }
  }
}

/** 校验文本类型填空项的格式与字数，只提示首个不符合的限制 */
function validateBlankText(
  addError: AddAnswerError,
  blank: SurveyAxis,
  value: string,
  location: AnswerLocation
) {
  const text = normalizeFormatText(blank.format, value)
  if (text === null || !isTextFormatMatched(blank.format, text)) {
    addError('FORMAT', INVALID_FORMAT, location)
    return
  }
  const length = getCodePointLength(text)
  const minLength = blank.minLength ?? 0
  const maxLength = blank.maxLength ?? 0
  if (length < minLength) {
    addError('LENGTH', `至少输入 ${minLength} 个字`, location)
  } else if (maxLength > 0 && length > maxLength) {
    addError('LENGTH', `最多输入 ${maxLength} 个字`, location)
  }
}

/** 校验自增矩阵、子表单；空行不计数，也不校验 */
function validateRows(addError: AddAnswerError, question: SurveyQuestion, raw: unknown) {
  if (!Array.isArray(raw)) {
    addError('FORMAT', INVALID_FORMAT, ROOT)
    return
  }
  // 1. 校验行数
  const count = raw.filter((row) => !isEmptyValue(row)).length
  const minRows = getIntProp(question, 'minRows', 0)
  const maxRows = Math.min(
    getIntProp(question, 'maxRows', SURVEY_MAX_DYNAMIC_ROWS),
    SURVEY_MAX_DYNAMIC_ROWS
  )
  if (count > maxRows) {
    addError('COUNT', `最多填写 ${maxRows} 行`, ROOT)
    return
  }
  if (count < minRows) {
    addError('COUNT', `至少填写 ${minRows} 行`, ROOT)
  }
  // 2. 逐行校验
  raw.forEach((row, index) => {
    if (isEmptyValue(row)) {
      return
    }
    const rowKey = `#${index + 1}`
    const rowLabel = `第 ${index + 1} 行`
    if (question.type === SurveyQuestionTypeEnum.MATRIX_AUTO) {
      validateCells(addError, question, question.cols, row, false, rowKey, rowLabel)
    } else {
      validateSubformRow(addError, question, row, rowKey, rowLabel)
    }
  })
}

/** 校验子表单的一行 */
function validateSubformRow(
  addError: AddAnswerError,
  question: SurveyQuestion,
  raw: unknown,
  rowKey: string,
  rowLabel: string
) {
  const location: AnswerLocation = { rowKey, columnKey: '', label: `的「${rowLabel}」` }
  if (!isPlainObject(raw)) {
    addError('FORMAT', INVALID_FORMAT, location)
    return
  }
  for (const child of question.children ?? []) {
    validateValue(addError, child, readKey(raw, child.key), {
      rowKey,
      columnKey: child.key,
      label: `的「${rowLabel} / ${toPlainText(child.title) || child.key}」`
    })
  }
  if (hasUnknownKey(raw, getKeys(question.children))) {
    addError('OPTION', '包含无效的列', location)
  }
}

// ========== 名额槽位 ==========

/**
 * 拼接名额项 Key
 *
 * @param first 矩阵行 Key，或预约日期 yyyyMMdd
 * @param second 矩阵列 Key，或预约时段 HHmm-HHmm
 */
export function buildSlotItemKey(first: string, second: string): string {
  return `${first}${SLOT_ITEM_KEY_SEPARATOR}${second}`
}

/** 拆分矩阵格、预约时段的名额项 Key；格式不正确时返回 null */
export function splitSlotItemKey(itemKey: string): [string, string] | null {
  const [first, second, ...rest] = itemKey.split(SLOT_ITEM_KEY_SEPARATOR)
  return first && second && rest.length === 0 ? [first, second] : null
}

/**
 * 拼接交叉配额的题目 Key 或名额项 Key
 *
 * @param first 题目 A 或选项 A 的 Key
 * @param second 题目 B 或选项 B 的 Key
 */
export function buildCrossKey(first: string, second: string): string {
  return `${first}${CROSS_KEY_SEPARATOR}${second}`
}

/** 拆分交叉配额的题目 Key 或名额项 Key；格式不正确时返回 null */
export function splitCrossKey(key: string): [string, string] | null {
  const [first, second, ...rest] = key.split(CROSS_KEY_SEPARATOR)
  return first && second && rest.length === 0 ? [first, second] : null
}

/** 获取槽位的索引键；同一道题或同一组题只有一种名额类型，题目与名额项即可唯一定位 */
export function getSlotKey(slot: Pick<SurveySlot, 'itemKey' | 'questionKey'>): string {
  return `${slot.questionKey}${SLOT_ITEM_KEY_SEPARATOR}${slot.itemKey}`
}

/** 获取清洗后的答案占用的全部槽位，按题目与名额项升序排列 */
export function buildSlots(schema: SurveySchema, answers: SurveyAnswers): SurveySlot[] {
  const slots: SurveySlot[] = []
  getQuestionMap(schema).forEach((question, questionKey) => {
    const answer = getQuestionTypeMeta(question.type)?.quotable
      ? normalizeAnswer(question, readKey(answers, questionKey))
      : null
    if (answer === null) {
      return
    }
    switch (question.type) {
      case SurveyQuestionTypeEnum.MATRIX_RADIO:
      case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
        for (const [rowKey, cols] of Object.entries(answer)) {
          const columnKeys: string[] = Array.isArray(cols) ? cols : [cols]
          slots.push(
            ...columnKeys.map((columnKey) => ({
              questionKey,
              type: SurveyOptionQuotaTypeEnum.MATRIX,
              itemKey: buildSlotItemKey(rowKey, columnKey)
            }))
          )
        }
        break
      case SurveyQuestionTypeEnum.BOOKING:
        slots.push({
          questionKey,
          type: SurveyOptionQuotaTypeEnum.BOOKING,
          itemKey: buildSlotItemKey(answer.date, answer.slot)
        })
        break
      default:
        slots.push(
          ...asKeys(answer.keys).map((itemKey) => ({
            questionKey,
            type: SurveyOptionQuotaTypeEnum.OPTION,
            itemKey
          }))
        )
    }
  })
  return slots.sort(
    (a, b) => compareKey(a.questionKey, b.questionKey) || compareKey(a.itemKey, b.itemKey)
  )
}

/** 按字符编码比较 Key，与服务端的排序一致 */
function compareKey(left: string, right: string): number {
  if (left === right) {
    return 0
  }
  return left < right ? -1 : 1
}
