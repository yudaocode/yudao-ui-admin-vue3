import type { SurveyAxis, SurveyFileAnswer, SurveyOption, SurveyQuestion } from '@/api/survey/types'

import { toPlainText } from '@/utils'
import { SurveyCellTypeEnum, SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  asKeys,
  asList,
  asMap,
  findByKey,
  getCellOptions,
  getCellType,
  getMemberText,
  getScoreAnswerReason,
  getScoreAnswerValue,
  isChoiceType,
  isEmptyValue,
  readKey,
  toText
} from '@/views/survey/components/schema'

import { maskAnswerText } from './mask'

/** 答案格式化选项 */
interface AnswerFormatOptions {
  rowKey?: string // 只取矩阵的某一行
  resolveArea?: (code: string) => string | undefined // 行政码转地区名
  resolveText?: (text: string) => string // 选项、行列文案转纯文本，可替换其中的引用
  masked?: boolean // 手机号、邮箱、身份证题是否脱敏，含子表单中的子题
}

/** 获取选项、行列的纯文本名称，找不到时返回 Key */
function getLabel(
  items: { key: string; label: string }[] | undefined,
  key: string,
  options: AnswerFormatOptions
): string {
  const label = findByKey(items, key)?.label
  if (!label) {
    return key
  }
  return (options.resolveText ? options.resolveText(label) : toPlainText(label)) || key
}

/** 格式化选择类答案，补充文本跟在选项名后；动态选项已删除时使用答案中的文案快照 */
function formatChoice(
  items: SurveyOption[] | undefined,
  value: unknown,
  options: AnswerFormatOptions
) {
  const texts = asMap(asMap(value).texts)
  const labels = asMap(asMap(value).labels)
  return asKeys(asMap(value).keys)
    .map((key) => {
      const label = findByKey(items, key)
        ? getLabel(items, key, options)
        : toText(readKey(labels, key)) || key
      const text = toText(readKey(texts, key))
      return text ? `${label}：${text}` : label
    })
    .join('、')
}

/** 格式化级联答案；外部接口的节点已下线时使用答案中的文案快照 */
function formatCascader(question: SurveyQuestion, value: unknown, options: AnswerFormatOptions) {
  const labels = asMap(asMap(value).labels)
  let items = question.options
  return asKeys(asMap(value).paths)
    .map((key) => {
      const item = findByKey(items, key)
      const label = item ? getLabel(items, key, options) : toText(readKey(labels, key)) || key
      items = item?.children
      return label
    })
    .join('/')
}

/** 格式化省市区答案 */
function formatAddress(value: unknown, options: AnswerFormatOptions) {
  const area = asKeys(asMap(value).paths)
    .map((code) => options.resolveArea?.(code) ?? code)
    .join('/')
  return [area, toText(asMap(value).detail)].filter(Boolean).join(' ')
}

/** 格式化评分、NPS 答案；有补充说明时一并展示 */
function formatScore(value: unknown): string {
  const text = toText(getScoreAnswerValue(value))
  const reason = getScoreAnswerReason(value)
  return reason ? `${text} 分（${reason}）` : text
}

/** 格式化预约日期 YYYYMMDD */
function formatBookingDate(date: string): string {
  return date.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3')
}

/** 格式化预约时段 HHmm-HHmm */
function formatBookingSlot(slot: string): string {
  return slot.replace(/(\d{2})(\d{2})/g, '$1:$2')
}

/** 格式化单元格 */
function formatCell(
  question: SurveyQuestion,
  axis: SurveyAxis,
  value: unknown,
  options: AnswerFormatOptions
): string {
  switch (getCellType(question, axis)) {
    case SurveyCellTypeEnum.SELECT:
    case SurveyCellTypeEnum.RADIO:
    case SurveyCellTypeEnum.CHECKBOX:
      return asKeys(Array.isArray(value) ? value : [value])
        .map((key) => getLabel(getCellOptions(question, axis), key, options))
        .join('、')
    default:
      return toText(value)
  }
}

/** 格式化同一行的多个单元格，跳过未填写的列 */
function formatCells(
  question: SurveyQuestion,
  axes: SurveyAxis[] | undefined,
  value: unknown,
  options: AnswerFormatOptions
): string {
  return (axes ?? [])
    .map((axis) => {
      const text = formatCell(question, axis, readKey(asMap(value), axis.key), options)
      return text ? `${getLabel(axes, axis.key, options)}：${text}` : ''
    })
    .filter(Boolean)
    .join('；')
}

/** 格式化矩阵的一行 */
function formatMatrixRow(question: SurveyQuestion, value: unknown, options: AnswerFormatOptions) {
  switch (question.type) {
    case SurveyQuestionTypeEnum.MATRIX_RADIO:
    case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
      return asKeys(Array.isArray(value) ? value : [value])
        .map((key) => getLabel(question.cols, key, options))
        .join('、')
    case SurveyQuestionTypeEnum.MATRIX_SCALE:
    case SurveyQuestionTypeEnum.MATRIX_RATE:
    case SurveyQuestionTypeEnum.MATRIX_SLIDER:
      return toText(value)
    default:
      return formatCells(question, question.cols, value, options)
  }
}

/** 格式化固定行矩阵；指定行时不带行名 */
function formatMatrix(question: SurveyQuestion, value: unknown, options: AnswerFormatOptions) {
  if (options.rowKey) {
    return formatMatrixRow(question, readKey(asMap(value), options.rowKey), options)
  }
  return (question.rows ?? [])
    .map((row) => {
      const text = formatMatrixRow(question, readKey(asMap(value), row.key), options)
      return text ? `${getLabel(question.rows, row.key, options)}：${text}` : ''
    })
    .filter(Boolean)
    .join('\n')
}

/** 格式化子表单的一行 */
function formatSubformRow(question: SurveyQuestion, value: unknown, options: AnswerFormatOptions) {
  return (question.children ?? [])
    .map((child) => {
      const title = options.resolveText
        ? options.resolveText(child.title)
        : toPlainText(child.title)
      const text = formatAnswer(child, readKey(asMap(value), child.key), {
        ...options,
        rowKey: undefined
      })
      return text ? `${title}：${text}` : ''
    })
    .filter(Boolean)
    .join('；')
}

/** 为动态行加序号，跳过空行 */
function joinDynamicRows(rows: string[]) {
  return rows
    .filter(Boolean)
    .map((text, index) => `${index + 1}. ${text}`)
    .join('\n')
}

/**
 * 答案转纯文本，矩阵行与动态行以换行分隔
 *
 * @param question 答卷所属版本的题目
 * @param value 答案
 * @param options 格式化选项
 * @returns 纯文本，未作答时为空串
 */
export function formatAnswer(
  question: SurveyQuestion,
  value: unknown,
  options: AnswerFormatOptions = {}
): string {
  if (isEmptyValue(value)) {
    return ''
  }
  const { type } = question
  if (isChoiceType(type)) {
    return formatChoice(question.options, value, options)
  }
  switch (type) {
    case SurveyQuestionTypeEnum.RATE:
    case SurveyQuestionTypeEnum.NPS:
      return formatScore(value)
    case SurveyQuestionTypeEnum.CASCADER:
      return formatCascader(question, value, options)
    case SurveyQuestionTypeEnum.ADDRESS:
      return formatAddress(value, options)
    case SurveyQuestionTypeEnum.SORT:
      return asKeys(value)
        .map((key) => getLabel(question.options, key, options))
        .join(' > ')
    case SurveyQuestionTypeEnum.PROPORTION:
      return (question.options ?? [])
        .map((item) => {
          const text = toText(readKey(asMap(value), item.key))
          return text ? `${getLabel(question.options, item.key, options)}：${text}` : ''
        })
        .filter(Boolean)
        .join('；')
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK:
      return formatCells(question, question.blanks, value, options)
    case SurveyQuestionTypeEnum.DATE_RANGE: {
      const { start, end } = asMap(value)
      return [toText(start), toText(end)].filter(Boolean).join(' 至 ')
    }
    case SurveyQuestionTypeEnum.BOOKING: {
      const { date, slot } = asMap(value)
      return `${formatBookingDate(toText(date))} ${formatBookingSlot(toText(slot))}`.trim()
    }
    case SurveyQuestionTypeEnum.MATRIX_AUTO:
      return joinDynamicRows(
        asList(value).map((row) => formatCells(question, question.cols, row, options))
      )
    case SurveyQuestionTypeEnum.SUBFORM:
      return joinDynamicRows(asList(value).map((row) => formatSubformRow(question, row, options)))
    case SurveyQuestionTypeEnum.UPLOAD:
      return getAnswerFiles(value)
        .map((file) => file.name)
        .join('、')
    case SurveyQuestionTypeEnum.SIGNATURE:
      return '已签名'
    case SurveyQuestionTypeEnum.LOCATION: {
      const { addr, lng, lat } = asMap(value)
      return toText(addr) || [toText(lng), toText(lat)].filter(Boolean).join(', ')
    }
    case SurveyQuestionTypeEnum.USER_SELECT:
    case SurveyQuestionTypeEnum.DEPT_SELECT:
      return getMemberText(value)
    case SurveyQuestionTypeEnum.INPUT_MOBILE:
    case SurveyQuestionTypeEnum.INPUT_EMAIL:
    case SurveyQuestionTypeEnum.INPUT_ID_CARD:
      return options.masked ? maskAnswerText(type, toText(value)) : toText(value)
    default:
      return type.startsWith('matrix_') ? formatMatrix(question, value, options) : toText(value)
  }
}

/** 获取上传题的文件 */
export function getAnswerFiles(value: unknown): SurveyFileAnswer[] {
  return asList(value).filter((file) => toText(asMap(file).url))
}
