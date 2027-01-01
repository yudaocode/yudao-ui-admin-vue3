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
  getDateGranularity,
  isChoiceType,
  SURVEY_MATRIX_NUMBER_TYPES,
  SURVEY_NUMBER_TYPES
} from '@/views/survey/components/schema'

/** 取值控件 */
export type FilterControl =
  'select' | 'cascader' | 'area' | 'user' | 'dept' | 'number' | 'date' | 'time' | 'booking' | 'text'

/** 下拉选项 */
export interface FilterOption {
  key: string // 标识
  label: string // 名称
}

/** 题目的筛选方式 */
export interface FilterRule {
  control: FilterControl // 取值控件
  operators: string[] // 可用的操作符
  options?: SurveyOption[] // 可选值，选择类使用
  granularity?: string // 日期的填写粒度，缺省为年月日
}

/** 筛选条件表单 */
export interface FilterForm {
  questionKey: string // 题目 Key
  rowKey: string // 矩阵行 Key，为空表示任意行
  columnKey: string // 列、填空项、子题或选项 Key
  operator: string // 操作符
  value: string // 比较值，区间时为起始值
  value2: string // 区间的结束值
}

export const MAX_FILTER_COUNT = 5

export const MAX_FILTER_VALUE_LENGTH = 128 // 更长的文本不参与筛选

const EMPTY_OPERATORS = [
  SurveyAnswerFilterOperatorEnum.IS_NULL,
  SurveyAnswerFilterOperatorEnum.NOT_NULL
]
const OPTION_OPERATORS = [
  SurveyAnswerFilterOperatorEnum.EQ,
  SurveyAnswerFilterOperatorEnum.NE,
  ...EMPTY_OPERATORS
]
const NUMBER_OPERATORS = [
  SurveyAnswerFilterOperatorEnum.EQ,
  SurveyAnswerFilterOperatorEnum.NE,
  SurveyAnswerFilterOperatorEnum.GT,
  SurveyAnswerFilterOperatorEnum.GTE,
  SurveyAnswerFilterOperatorEnum.LT,
  SurveyAnswerFilterOperatorEnum.LTE,
  SurveyAnswerFilterOperatorEnum.BETWEEN,
  ...EMPTY_OPERATORS
]
const DATE_OPERATORS = [
  SurveyAnswerFilterOperatorEnum.EQ,
  SurveyAnswerFilterOperatorEnum.NE,
  SurveyAnswerFilterOperatorEnum.GTE,
  SurveyAnswerFilterOperatorEnum.LTE,
  SurveyAnswerFilterOperatorEnum.BETWEEN,
  ...EMPTY_OPERATORS
]
const TEXT_OPERATORS = [
  SurveyAnswerFilterOperatorEnum.LIKE,
  SurveyAnswerFilterOperatorEnum.NOT_LIKE,
  SurveyAnswerFilterOperatorEnum.EQ,
  SurveyAnswerFilterOperatorEnum.NE,
  ...EMPTY_OPERATORS
]

/** 所选状态是否支持题目条件；只有有效答卷写入题目投影，其它状态按题目筛选总是没有结果 */
export function isQuestionFilterSupported(status?: number): boolean {
  return !status || status === SurveyAnswerStatusEnum.VALID
}

/** 操作符是否不需要比较值 */
export function isUnaryFilterOperator(operator: string): boolean {
  return EMPTY_OPERATORS.some((item) => item === operator)
}

/** 操作符是否需要起止两个比较值 */
export function isRangeFilterOperator(operator: string): boolean {
  return operator === SurveyAnswerFilterOperatorEnum.BETWEEN
}

/** 获取操作符名称 */
export function getFilterOperatorLabel(operator: string, control: FilterControl): string {
  switch (operator) {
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
        operators: NUMBER_OPERATORS
      }
    case SurveyCellTypeEnum.DATE:
      return {
        control: 'date',
        operators: DATE_OPERATORS
      }
    case SurveyCellTypeEnum.SELECT:
    case SurveyCellTypeEnum.RADIO:
    case SurveyCellTypeEnum.CHECKBOX:
      return {
        control: 'select',
        operators: OPTION_OPERATORS,
        options
      }
    default:
      return {
        control: 'text',
        operators: TEXT_OPERATORS
      }
  }
}

/** 获取题目的筛选方式；需要指定列的题，按所选的列决定 */
export function getFilterRule(question: SurveyQuestion, columnKey?: string): FilterRule {
  const { type } = question
  if (isChoiceType(type)) {
    return {
      control: 'select',
      operators: OPTION_OPERATORS,
      options: question.options
    }
  }
  if (SURVEY_NUMBER_TYPES.includes(type) || SURVEY_MATRIX_NUMBER_TYPES.includes(type)) {
    return {
      control: 'number',
      operators: NUMBER_OPERATORS
    }
  }
  switch (type) {
    case SurveyQuestionTypeEnum.CASCADER:
      return {
        control: 'cascader',
        operators: OPTION_OPERATORS,
        options: question.options
      }
    case SurveyQuestionTypeEnum.ADDRESS:
      return {
        control: 'area',
        operators: OPTION_OPERATORS
      }
    case SurveyQuestionTypeEnum.USER_SELECT:
      return {
        control: 'user',
        operators: OPTION_OPERATORS
      }
    case SurveyQuestionTypeEnum.DEPT_SELECT:
      return {
        control: 'dept',
        operators: OPTION_OPERATORS
      }
    case SurveyQuestionTypeEnum.MATRIX_RADIO:
    case SurveyQuestionTypeEnum.MATRIX_CHECKBOX:
      return {
        control: 'select',
        operators: OPTION_OPERATORS,
        options: question.cols
      }
    case SurveyQuestionTypeEnum.FORMULA:
    case SurveyQuestionTypeEnum.SORT:
    case SurveyQuestionTypeEnum.PROPORTION:
    case SurveyQuestionTypeEnum.UPLOAD:
    case SurveyQuestionTypeEnum.SIGNATURE:
      return {
        control: 'number',
        operators: NUMBER_OPERATORS
      }
    case SurveyQuestionTypeEnum.DATE:
      return {
        control: 'date',
        operators: DATE_OPERATORS,
        granularity: getDateGranularity(question)
      }
    case SurveyQuestionTypeEnum.DATE_RANGE:
      return {
        control: 'date',
        operators: DATE_OPERATORS
      }
    case SurveyQuestionTypeEnum.TIME:
      return {
        control: 'time',
        operators: DATE_OPERATORS
      }
    case SurveyQuestionTypeEnum.BOOKING:
      return {
        control: 'booking',
        operators: OPTION_OPERATORS
      }
    case SurveyQuestionTypeEnum.MULTI_BLANK:
    case SurveyQuestionTypeEnum.HORZ_BLANK: {
      const blank = findByKey(question.blanks, columnKey)
      return getCellRule(blank ? getCellType(question, blank) : SurveyCellTypeEnum.TEXT, [])
    }
    case SurveyQuestionTypeEnum.MATRIX_INPUT:
    case SurveyQuestionTypeEnum.MATRIX_NUMBER:
    case SurveyQuestionTypeEnum.MATRIX_SELECT:
    case SurveyQuestionTypeEnum.MATRIX_MIXED:
    case SurveyQuestionTypeEnum.MATRIX_AUTO: {
      const col = findByKey(question.cols, columnKey)
      return col
        ? getCellRule(getCellType(question, col), getCellOptions(question, col))
        : getCellRule(SurveyCellTypeEnum.TEXT, [])
    }
    case SurveyQuestionTypeEnum.SUBFORM: {
      const child = findByKey(question.children, columnKey)
      return child ? getFilterRule(child) : getCellRule(SurveyCellTypeEnum.TEXT, [])
    }
    default:
      return {
        control: 'text',
        operators: TEXT_OPERATORS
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
    columnKey: '',
    operator: '',
    value: '',
    value2: ''
  }
}

/** 条件是否填写完整 */
export function isFilterComplete(form: FilterForm, question?: SurveyQuestion): boolean {
  if (!question || !form.operator || (!form.columnKey && getFilterCols(question).length > 0)) {
    return false
  }
  if (isUnaryFilterOperator(form.operator)) {
    return true
  }
  return (
    form.value.trim() !== '' && (!isRangeFilterOperator(form.operator) || form.value2.trim() !== '')
  )
}

/** 区间的起止是否倒置；日期、时间格式定长，按字符串比较 */
export function isFilterRangeReversed(form: FilterForm, question: SurveyQuestion): boolean {
  if (!isRangeFilterOperator(form.operator)) {
    return false
  }
  return getFilterRule(question, form.columnKey).control === 'number'
    ? Number(form.value) > Number(form.value2)
    : form.value > form.value2
}

/** 转为接口的预约筛选条件；预约日期在接口中作为列标识，时段都含连接符，「不是」等同于该日期没有预约 */
function toBookingFilter(form: FilterForm): SurveyAnswerFilterVO {
  const { operator, questionKey, value } = form
  if (isUnaryFilterOperator(operator)) {
    return {
      questionKey,
      operator
    }
  }
  if (operator === SurveyAnswerFilterOperatorEnum.NE) {
    return {
      questionKey,
      columnKey: value,
      operator: SurveyAnswerFilterOperatorEnum.IS_NULL
    }
  }
  return {
    questionKey,
    columnKey: value,
    operator: SurveyAnswerFilterOperatorEnum.LIKE,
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
    columnKey: form.columnKey || undefined,
    operator: form.operator,
    value: isUnaryFilterOperator(form.operator) ? undefined : form.value.trim(),
    value2: isRangeFilterOperator(form.operator) ? form.value2.trim() : undefined
  }
}
