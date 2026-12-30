import type { SurveyAnswerFilterVO } from '@/api/survey/answer'
import type { SurveyOption, SurveyQuestion } from '@/api/survey/types'

import { toPlainText } from '@/utils'
import {
  SurveyAnswerFilterOperatorEnum,
  SurveyAnswerStatusEnum,
  SurveyCellTypeEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import {
  findByKey,
  getCellOptions,
  getCellType,
  isChoiceType,
  SURVEY_MATRIX_NUMBER_TYPES,
  SURVEY_NUMBER_TYPES
} from '@/views/survey/components/schema'

/** 取值控件 */
export type FilterControl =
  'select' | 'cascader' | 'area' | 'number' | 'date' | 'time' | 'booking' | 'text'

/** 下拉选项 */
export interface FilterOption {
  key: string // 标识
  label: string // 名称
}

/** 题目的筛选方式 */
export interface FilterRule {
  control: FilterControl // 取值控件
  ops: string[] // 可用的操作符
  options?: SurveyOption[] // 可选值，选择类使用
}

/** 筛选条件表单 */
export interface FilterForm {
  questionKey: string // 题目 Key
  rowKey: string // 矩阵行 Key，为空表示任意行
  colKey: string // 列、填空项、子题或选项 Key
  op: string // 操作符
  value: string // 比较值，区间时为起始值
  value2: string // 区间的结束值
}

export const MAX_FILTER_COUNT = 5

export const MAX_FILTER_VALUE_LENGTH = 128 // 更长的文本不参与筛选

const EMPTY_OPS = [SurveyAnswerFilterOperatorEnum.IS_NULL, SurveyAnswerFilterOperatorEnum.NOT_NULL]
const OPTION_OPS = [
  SurveyAnswerFilterOperatorEnum.EQ,
  SurveyAnswerFilterOperatorEnum.NE,
  ...EMPTY_OPS
]
const NUMBER_OPS = [
  SurveyAnswerFilterOperatorEnum.EQ,
  SurveyAnswerFilterOperatorEnum.NE,
  SurveyAnswerFilterOperatorEnum.GT,
  SurveyAnswerFilterOperatorEnum.GTE,
  SurveyAnswerFilterOperatorEnum.LT,
  SurveyAnswerFilterOperatorEnum.LTE,
  SurveyAnswerFilterOperatorEnum.BETWEEN,
  ...EMPTY_OPS
]
const DATE_OPS = [
  SurveyAnswerFilterOperatorEnum.EQ,
  SurveyAnswerFilterOperatorEnum.NE,
  SurveyAnswerFilterOperatorEnum.GTE,
  SurveyAnswerFilterOperatorEnum.LTE,
  SurveyAnswerFilterOperatorEnum.BETWEEN,
  ...EMPTY_OPS
]
const TEXT_OPS = [
  SurveyAnswerFilterOperatorEnum.LIKE,
  SurveyAnswerFilterOperatorEnum.NOT_LIKE,
  SurveyAnswerFilterOperatorEnum.EQ,
  SurveyAnswerFilterOperatorEnum.NE,
  ...EMPTY_OPS
]

/** 所选状态是否支持题目条件；只有有效答卷写入题目投影，其它状态按题目筛选总是没有结果 */
export function isQuestionFilterSupported(status?: number): boolean {
  return !status || status === SurveyAnswerStatusEnum.VALID
}

/** 操作符是否不需要比较值 */
export function isUnaryFilterOp(op: string): boolean {
  return EMPTY_OPS.some((item) => item === op)
}

/** 操作符是否需要起止两个比较值 */
export function isRangeFilterOp(op: string): boolean {
  return op === SurveyAnswerFilterOperatorEnum.BETWEEN
}

/** 获取操作符名称 */
export function getFilterOpLabel(op: string, control: FilterControl): string {
  switch (op) {
    case SurveyAnswerFilterOperatorEnum.NE:
      return control === 'number' ? '不等于' : '不是'
    case SurveyAnswerFilterOperatorEnum.GT:
      return '大于'
    case SurveyAnswerFilterOperatorEnum.GTE:
      return control === 'number' ? '大于等于' : '不早于'
    case SurveyAnswerFilterOperatorEnum.LT:
      return '小于'
    case SurveyAnswerFilterOperatorEnum.LTE:
      return control === 'number' ? '小于等于' : '不晚于'
    case SurveyAnswerFilterOperatorEnum.BETWEEN:
      return '介于'
    case SurveyAnswerFilterOperatorEnum.LIKE:
      return '包含'
    case SurveyAnswerFilterOperatorEnum.NOT_LIKE:
      return '不包含'
    case SurveyAnswerFilterOperatorEnum.IS_NULL:
      return '为空'
    case SurveyAnswerFilterOperatorEnum.NOT_NULL:
      return '不为空'
    default:
      return control === 'number' ? '等于' : '是'
  }
}

/** 转为下拉选项 */
function toOptions(items?: { key: string; label: string }[]): FilterOption[] {
  return (items ?? []).map((item) => ({
    key: item.key,
    label: toPlainText(item.label) || item.key
  }))
}

/** 获取可以指定的矩阵行，动态行不支持指定 */
export function getFilterRows(question: SurveyQuestion): FilterOption[] {
  return toOptions(question.rows)
}

/** 获取需要指定的列、填空项、子题或选项；为空表示题目只有一个值 */
export function getFilterCols(question: SurveyQuestion): FilterOption[] {
  switch (question.type) {
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK:
      return toOptions(question.blanks)
    case SurveyQuestionTypeEnum.MATRIX_INPUT:
    case SurveyQuestionTypeEnum.MATRIX_NUMBER:
    case SurveyQuestionTypeEnum.MATRIX_SELECT:
    case SurveyQuestionTypeEnum.MATRIX_MIXED:
    case SurveyQuestionTypeEnum.MATRIX_AUTO:
      return toOptions(question.cols)
    case SurveyQuestionTypeEnum.SUBFORM:
      return toOptions(question.children?.map((item) => ({ key: item.key, label: item.title })))
    case SurveyQuestionTypeEnum.SORT:
    case SurveyQuestionTypeEnum.PROPORTION:
      return toOptions(question.options)
    case SurveyQuestionTypeEnum.DATE_RANGE:
      return [
        { key: 'start', label: '开始日期' },
        { key: 'end', label: '结束日期' }
      ]
    default:
      return []
  }
}

/** 获取单元格的筛选方式 */
function getCellRule(type: string, options: SurveyOption[]): FilterRule {
  switch (type) {
    case SurveyCellTypeEnum.NUMBER:
      return {
        control: 'number',
        ops: NUMBER_OPS
      }
    case SurveyCellTypeEnum.DATE:
      return {
        control: 'date',
        ops: DATE_OPS
      }
    case SurveyCellTypeEnum.SELECT:
    case SurveyCellTypeEnum.RADIO:
    case SurveyCellTypeEnum.CHECKBOX:
      return {
        control: 'select',
        ops: OPTION_OPS,
        options
      }
    default:
      return {
        control: 'text',
        ops: TEXT_OPS
      }
  }
}

/** 获取题目的筛选方式；需要指定列的题，按所选的列决定 */
export function getFilterRule(question: SurveyQuestion, colKey?: string): FilterRule {
  const { type } = question
  if (isChoiceType(type)) {
    return {
      control: 'select',
      ops: OPTION_OPS,
      options: question.options
    }
  }
  if (SURVEY_NUMBER_TYPES.includes(type) || SURVEY_MATRIX_NUMBER_TYPES.includes(type)) {
    return {
      control: 'number',
      ops: NUMBER_OPS
    }
  }
  switch (type) {
    case SurveyQuestionTypeEnum.CASCADER:
      return {
        control: 'cascader',
        ops: OPTION_OPS,
        options: question.options
      }
    case SurveyQuestionTypeEnum.ADDRESS:
      return {
        control: 'area',
        ops: OPTION_OPS
      }
    case SurveyQuestionTypeEnum.MATRIX_RADIO:
    case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
      return {
        control: 'select',
        ops: OPTION_OPS,
        options: question.cols
      }
    case SurveyQuestionTypeEnum.FORMULA:
    case SurveyQuestionTypeEnum.SORT:
    case SurveyQuestionTypeEnum.PROPORTION:
    case SurveyQuestionTypeEnum.UPLOAD:
    case SurveyQuestionTypeEnum.SIGNATURE:
      return {
        control: 'number',
        ops: NUMBER_OPS
      }
    case SurveyQuestionTypeEnum.DATE:
    case SurveyQuestionTypeEnum.DATE_RANGE:
      return {
        control: 'date',
        ops: DATE_OPS
      }
    case SurveyQuestionTypeEnum.TIME:
      return {
        control: 'time',
        ops: DATE_OPS
      }
    case SurveyQuestionTypeEnum.BOOKING:
      return {
        control: 'booking',
        ops: OPTION_OPS
      }
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK: {
      const blank = findByKey(question.blanks, colKey)
      return getCellRule(blank ? getCellType(question, blank) : SurveyCellTypeEnum.TEXT, [])
    }
    case SurveyQuestionTypeEnum.MATRIX_INPUT:
    case SurveyQuestionTypeEnum.MATRIX_NUMBER:
    case SurveyQuestionTypeEnum.MATRIX_SELECT:
    case SurveyQuestionTypeEnum.MATRIX_MIXED:
    case SurveyQuestionTypeEnum.MATRIX_AUTO: {
      const col = findByKey(question.cols, colKey)
      return col
        ? getCellRule(getCellType(question, col), getCellOptions(question, col))
        : getCellRule(SurveyCellTypeEnum.TEXT, [])
    }
    case SurveyQuestionTypeEnum.SUBFORM: {
      const child = findByKey(question.children, colKey)
      return child ? getFilterRule(child) : getCellRule(SurveyCellTypeEnum.TEXT, [])
    }
    default:
      return {
        control: 'text',
        ops: TEXT_OPS
      }
  }
}

/** 数值含义的说明，避免把名次、文件数误认为答案 */
export function getFilterValueTip(question: SurveyQuestion): string {
  switch (question.type) {
    case SurveyQuestionTypeEnum.SORT:
      return '名次'
    case SurveyQuestionTypeEnum.UPLOAD:
      return '文件数'
    case SurveyQuestionTypeEnum.SIGNATURE:
      return '签名数'
    default:
      return '数值'
  }
}

/** 创建空的筛选条件 */
export function createFilterForm(): FilterForm {
  return {
    questionKey: '',
    rowKey: '',
    colKey: '',
    op: '',
    value: '',
    value2: ''
  }
}

/** 条件是否填写完整 */
export function isFilterComplete(form: FilterForm, question?: SurveyQuestion): boolean {
  if (!question || !form.op || (!form.colKey && getFilterCols(question).length > 0)) {
    return false
  }
  if (isUnaryFilterOp(form.op)) {
    return true
  }
  return form.value.trim() !== '' && (!isRangeFilterOp(form.op) || form.value2.trim() !== '')
}

/** 区间的起止是否倒置；日期、时间格式定长，按字符串比较 */
export function isFilterRangeReversed(form: FilterForm, question: SurveyQuestion): boolean {
  if (!isRangeFilterOp(form.op)) {
    return false
  }
  return getFilterRule(question, form.colKey).control === 'number'
    ? Number(form.value) > Number(form.value2)
    : form.value > form.value2
}

/** 转为接口的预约筛选条件；预约日期在接口中作为列标识，时段都含连接符，「不是」等同于该日期没有预约 */
function toBookingFilter(form: FilterForm): SurveyAnswerFilterVO {
  const { op, questionKey, value } = form
  if (isUnaryFilterOp(op)) {
    return {
      questionKey,
      op
    }
  }
  if (op === SurveyAnswerFilterOperatorEnum.NE) {
    return {
      questionKey,
      colKey: value,
      op: SurveyAnswerFilterOperatorEnum.IS_NULL
    }
  }
  return {
    questionKey,
    colKey: value,
    op: SurveyAnswerFilterOperatorEnum.LIKE,
    value: '-'
  }
}

/** 转为接口的筛选条件 */
export function toAnswerFilter(form: FilterForm, question: SurveyQuestion): SurveyAnswerFilterVO {
  if (question.type === SurveyQuestionTypeEnum.BOOKING) {
    return toBookingFilter(form)
  }
  return {
    questionKey: form.questionKey,
    rowKey: form.rowKey || undefined,
    colKey: form.colKey || undefined,
    op: form.op,
    value: isUnaryFilterOp(form.op) ? undefined : form.value.trim(),
    value2: isRangeFilterOp(form.op) ? form.value2.trim() : undefined
  }
}
