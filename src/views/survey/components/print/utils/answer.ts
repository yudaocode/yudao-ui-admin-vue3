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
  isChoiceType,
  isEmptyValue,
  readKey,
  toText
} from '@/views/survey/components/schema'

/** 答案格式化选项 */
export interface AnswerFormatOptions {
  rowKey?: string // 只取矩阵的某一行
  resolveArea?: (code: string) => string | undefined // 行政码转地区名
  resolveText?: (text: string) => string // 选项、行列文案转纯文本，可替换其中的引用
}

const IMAGE_PATTERN = /\.(png|jpe?g|gif|webp|bmp|svg)$/i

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

/** 格式化选择类答案，补充文本跟在选项名后 */
function formatChoice(items: SurveyOption[] | undefined, value: any, options: AnswerFormatOptions) {
  const texts = asMap(asMap(value).texts)
  return asKeys(asMap(value).keys)
    .map((key) => {
      const text = toText(readKey(texts, key))
      return text ? `${getLabel(items, key, options)}：${text}` : getLabel(items, key, options)
    })
    .join('、')
}

/** 格式化级联答案 */
function formatCascader(question: SurveyQuestion, value: any, options: AnswerFormatOptions) {
  let items = question.options
  return asKeys(asMap(value).paths)
    .map((key) => {
      const label = getLabel(items, key, options)
      items = findByKey(items, key)?.children
      return label
    })
    .join('/')
}

/** 格式化省市区答案 */
function formatAddress(value: any, options: AnswerFormatOptions) {
  const area = asKeys(asMap(value).paths)
    .map((code) => options.resolveArea?.(code) ?? code)
    .join('/')
  return [area, toText(asMap(value).detail)].filter(Boolean).join(' ')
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
  value: any,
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
  value: any,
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
function formatMatrixRow(question: SurveyQuestion, value: any, options: AnswerFormatOptions) {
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
function formatMatrix(question: SurveyQuestion, value: any, options: AnswerFormatOptions) {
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
function formatSubformRow(question: SurveyQuestion, value: any, options: AnswerFormatOptions) {
  return (question.children ?? [])
    .map((child) => {
      const text = formatAnswer(child, readKey(asMap(value), child.key), {
        ...options,
        rowKey: undefined
      })
      return text ? `${toPlainText(child.title)}：${text}` : ''
    })
    .filter(Boolean)
    .join('；')
}

/** 为动态行加序号 */
function joinDynamicRows(rows: string[]) {
  return rows.map((text, index) => `${index + 1}. ${text}`).join('\n')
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
  value: any,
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
        .filter((item) => toText(readKey(asMap(value), item.key)))
        .map(
          (item) => `${getLabel(question.options, item.key, options)}：${toText(value[item.key])}`
        )
        .join('；')
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK:
      return formatCells(question, question.blanks, value, options)
    case SurveyQuestionTypeEnum.DATE_RANGE:
      return [toText(value.start), toText(value.end)].filter(Boolean).join(' 至 ')
    case SurveyQuestionTypeEnum.BOOKING:
      return `${formatBookingDate(toText(value.date))} ${formatBookingSlot(toText(value.slot))}`.trim()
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
    case SurveyQuestionTypeEnum.LOCATION:
      return toText(value.addr) || [toText(value.lng), toText(value.lat)].join(', ')
    default:
      return type.startsWith('matrix_') ? formatMatrix(question, value, options) : toText(value)
  }
}

/** 获取上传题的文件 */
function getAnswerFiles(value: any): SurveyFileAnswer[] {
  return asList(value).filter((file) => toText(asMap(file).url))
}

/** 获取可以直接展示的图片：手写签名与图片附件 */
export function getAnswerImages(question: SurveyQuestion, value: any): string[] {
  if (question.type === SurveyQuestionTypeEnum.SIGNATURE) {
    return toText(value) ? [toText(value)] : []
  }
  if (question.type !== SurveyQuestionTypeEnum.UPLOAD) {
    return []
  }
  return getAnswerFiles(value)
    .filter((file) => IMAGE_PATTERN.test(file.name) || IMAGE_PATTERN.test(file.url.split('?')[0]))
    .map((file) => file.url)
}
