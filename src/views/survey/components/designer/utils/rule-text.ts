import type {
  SurveyLogicCondition,
  SurveyLogicRule,
  SurveyOption,
  SurveyQuestion
} from '@/api/survey/types'

import type { SurveyReference } from './references'

import { toPlainText } from '@/utils'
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
  findByKey,
  getCellOptions,
  getCellType,
  getConditionValueKeys,
  isChoiceType,
  isSingleChoice,
  isDynamicOption,
  isFixedMatrixType,
  SURVEY_DATE_TYPES,
  SURVEY_MATRIX_CHOICE_TYPES,
  toText
} from '../../schema'

export const LOGIC_ACTIONS: { value: string; label: string; description: string }[] = [
  {
    value: SurveyLogicActionEnum.SHOW,
    label: '显示题目',
    description: '目标题默认隐藏，满足条件时显示'
  },
  {
    value: SurveyLogicActionEnum.JUMP,
    label: '跳转',
    description: '答完触发题后，跳过中间的题目'
  },
  {
    value: SurveyLogicActionEnum.FINISH_VALID,
    label: '提前结束',
    description: '后面的题目不再作答，答卷计为有效'
  },
  {
    value: SurveyLogicActionEnum.FINISH_SCREEN,
    label: '甄别淘汰',
    description: '结束作答，答卷不计入统计和名额'
  },
  {
    value: SurveyLogicActionEnum.SHOW_OPTIONS,
    label: '选项关联',
    description: '按前面题目的选择，决定显示哪些选项'
  },
  {
    value: SurveyLogicActionEnum.SET_VALUE,
    label: '自动勾选 / 赋值',
    description: '满足条件时自动填写目标题，填写人仍可修改'
  }
]

const COMPARE_LABELS: Partial<Record<string, string>> = {
  [SurveyLogicOperatorEnum.EQ]: '等于',
  [SurveyLogicOperatorEnum.NE]: '不等于',
  [SurveyLogicOperatorEnum.IN]: '等于其中任一项',
  [SurveyLogicOperatorEnum.NOT_IN]: '不等于其中任何一项',
  [SurveyLogicOperatorEnum.CONTAINS]: '包含',
  [SurveyLogicOperatorEnum.NOT_CONTAINS]: '不包含',
  [SurveyLogicOperatorEnum.GT]: '大于',
  [SurveyLogicOperatorEnum.GTE]: '大于等于',
  [SurveyLogicOperatorEnum.LT]: '小于',
  [SurveyLogicOperatorEnum.LTE]: '小于等于',
  [SurveyLogicOperatorEnum.BETWEEN]: '介于',
  [SurveyLogicOperatorEnum.ANSWERED]: '已作答',
  [SurveyLogicOperatorEnum.NOT_ANSWERED]: '未作答'
}

const CHOICE_LABELS: Partial<Record<string, string>> = {
  [SurveyLogicOperatorEnum.EQ]: '恰好选择',
  [SurveyLogicOperatorEnum.NE]: '不是恰好选择',
  [SurveyLogicOperatorEnum.IN]: '选中任意一项',
  [SurveyLogicOperatorEnum.NOT_IN]: '都没有选中',
  [SurveyLogicOperatorEnum.CONTAINS]: '全部选中',
  [SurveyLogicOperatorEnum.NOT_CONTAINS]: '没有全部选中'
}

const SINGLE_LABELS: Partial<Record<string, string>> = {
  [SurveyLogicOperatorEnum.EQ]: '选择了',
  [SurveyLogicOperatorEnum.NE]: '没有选择'
}

const DATE_LABELS: Partial<Record<string, string>> = {
  [SurveyLogicOperatorEnum.GT]: '晚于',
  [SurveyLogicOperatorEnum.GTE]: '不早于',
  [SurveyLogicOperatorEnum.LT]: '早于',
  [SurveyLogicOperatorEnum.LTE]: '不晚于'
}

const SINGLE_TYPES: string[] = [
  SurveyQuestionTypeEnum.CASCADER,
  SurveyQuestionTypeEnum.MATRIX_RADIO
] // 选择题以外，只能选择一项的题型

const SINGLE_CELL_TYPES: string[] = [SurveyCellTypeEnum.RADIO, SurveyCellTypeEnum.SELECT] // 只能选择一项的单元格类型

const MULTIPLE_OPERATORS: string[] = [
  SurveyLogicOperatorEnum.IN,
  SurveyLogicOperatorEnum.NOT_IN,
  SurveyLogicOperatorEnum.CONTAINS,
  SurveyLogicOperatorEnum.NOT_CONTAINS
] // 需要多个比较值的操作符

/** 条件值是否从选项或矩阵列中选取 */
export function isKeyCondition(question: SurveyQuestion, colKey?: string): boolean {
  return getConditionValueKeys(question, colKey) !== null
}

/** 获取条件值的候选项 */
export function getConditionOptions(question: SurveyQuestion, colKey?: string): SurveyOption[] {
  if (isChoiceType(question.type) || question.type === SurveyQuestionTypeEnum.CASCADER) {
    return question.options ?? []
  }
  if (SURVEY_MATRIX_CHOICE_TYPES.includes(question.type)) {
    return question.cols ?? []
  }
  const col = findByKey(question.cols, colKey)
  return col ? getCellOptions(question, col) : []
}

/** 操作符是否需要多个比较值 */
export function isMultipleOperator(op: string): boolean {
  return MULTIPLE_OPERATORS.includes(op)
}

/** 操作符是否不需要比较值 */
export function isAnswerOperator(op: string): boolean {
  return op === SurveyLogicOperatorEnum.ANSWERED || op === SurveyLogicOperatorEnum.NOT_ANSWERED
}

/** 获取操作符名称；条件限定到列时，按该列的单元格类型区分 */
export function getOperatorLabel(op: string, question?: SurveyQuestion, colKey?: string): string {
  const label = COMPARE_LABELS[op] ?? op
  if (!question) {
    return label
  }
  const col = findByKey(question.cols, colKey)
  const cellType = col ? getCellType(question, col) : ''
  if (isKeyCondition(question, colKey)) {
    const single =
      isSingleChoice(question) ||
      SINGLE_TYPES.includes(question.type) ||
      SINGLE_CELL_TYPES.includes(cellType)
    return (single && SINGLE_LABELS[op]) || CHOICE_LABELS[op] || label
  }
  if (SURVEY_DATE_TYPES.includes(question.type) || cellType === SurveyCellTypeEnum.DATE) {
    return DATE_LABELS[op] ?? label
  }
  return label
}

/** 查找选项文案，含级联下级 */
function findOptionLabel(options: SurveyOption[], key: string): string | undefined {
  for (const option of options) {
    const label =
      option.key === key ? toPlainText(option.label) : findOptionLabel(option.children ?? [], key)
    if (label !== undefined) {
      return label
    }
  }
  return undefined
}

/**
 * 描述条件
 *
 * @param areaNames 行政码 → 地区名，缺省时显示行政码
 */
function describeCondition(
  condition: SurveyLogicCondition,
  questionMap: Map<string, SurveyQuestion>,
  labels: Map<string, string>,
  areaNames?: Map<string, string>
): string {
  const { questionKey, rowKey, colKey, op, value } = condition
  const question = questionMap.get(questionKey)
  if (!question) {
    return '（题目已删除）'
  }
  const axes = isFixedMatrixType(question.type)
    ? [findByKey(question.rows, rowKey), findByKey(question.cols, colKey)]
    : [
        findByKey(question.blanks, colKey || rowKey) ??
          findByKey(question.options, colKey || rowKey)
      ]
  const parts = axes.flatMap((axis) => (axis ? [toPlainText(axis.label)] : []))
  const subject = [labels.get(questionKey), ...parts].join(' / ')
  const operator = getOperatorLabel(op, question, colKey)
  if (isAnswerOperator(op)) {
    return `${subject} ${operator}`
  }
  const values = Array.isArray(value) ? value : [value]
  if (op === SurveyLogicOperatorEnum.BETWEEN) {
    return `${subject} ${operator} ${toText(values[0]) || '？'} 与 ${toText(values[1]) || '？'} 之间`
  }
  const options = getConditionOptions(question, colKey)
  const keyed = isKeyCondition(question, colKey)
  const texts = asKeys(values).map((item) => {
    if (keyed) {
      // 动态选项可能只是暂时停用，展示原值便于核对
      const missing = isDynamicOption(question) ? `${item}（当前不可用）` : '已删除的选项'
      return `「${findOptionLabel(options, item) ?? missing}」`
    }
    return `「${(question.type === SurveyQuestionTypeEnum.ADDRESS && areaNames?.get(item)) || item}」`
  })
  return `${subject} ${operator} ${texts.join('、') || '（未填写）'}`
}

/** 规则中是否有省市区条件；描述这类条件需要加载地区名称 */
export function hasAddressCondition(
  rules: SurveyLogicRule[],
  questionMap: Map<string, SurveyQuestion>
): boolean {
  return rules.some((rule) =>
    rule.conditions?.some(
      ({ questionKey, value }) =>
        value && questionMap.get(questionKey)?.type === SurveyQuestionTypeEnum.ADDRESS
    )
  )
}

/** 描述赋值规则写入的值 */
function describeSetValue(question: SurveyQuestion | undefined, value: any): string {
  if (!question) {
    return '（未设置）'
  }
  if (question.type === SurveyQuestionTypeEnum.BOOLEAN) {
    return `「${toPlainText(question.options?.[value ? 0 : 1]?.label)}」`
  }
  const texts = isChoiceType(question.type)
    ? asKeys(value?.keys).map(
        (key) =>
          findOptionLabel(question.options ?? [], key) ??
          (isDynamicOption(question) ? `${key}（当前不可用）` : '已删除的选项')
      )
    : [toText(value)].filter(Boolean)
  return texts.map((text) => `「${text}」`).join('、') || '（未设置）'
}

/** 用自然语言描述规则 */
export function describeRule(
  rule: SurveyLogicRule,
  questionMap: Map<string, SurveyQuestion>,
  labels: Map<string, string>,
  areaNames?: Map<string, string>
): string {
  const getLabel = (key?: string) => labels.get(key ?? '') ?? '（题目已删除）'
  if (rule.action === SurveyLogicActionEnum.SHOW_OPTIONS) {
    const mode = rule.mode === SurveyLogicModeEnum.UNSELECTED ? '未选' : '已选'
    const target = rule.applyTo === SurveyLogicApplyToEnum.MATRIX_ROWS ? '矩阵行' : '选项'
    return `${getLabel(rule.targetQuestionKey)} 的${target}，只显示在 ${getLabel(rule.sourceQuestionKey)} 中${mode}的项`
  }
  const conditions = (rule.conditions ?? []).map((condition) =>
    describeCondition(condition, questionMap, labels, areaNames)
  )
  const when = conditions.length
    ? `当 ${conditions.join(rule.match === SurveyLogicMatchEnum.ANY ? '，或 ' : '，且 ')} 时，`
    : ''
  if (rule.action === SurveyLogicActionEnum.SHOW) {
    return `${when}显示 ${(rule.targets ?? []).map(getLabel).join('、') || '（未选择题目）'}`
  }
  if (rule.action === SurveyLogicActionEnum.SET_VALUE) {
    const question = questionMap.get(rule.targetQuestionKey ?? '')
    const clear = rule.clearOnUnmatch ? '，条件不满足时清空' : ''
    return `${when}将 ${getLabel(rule.targetQuestionKey)} 设为 ${describeSetValue(question, rule.setValue)}${clear}`
  }
  const anchor = rule.anchor ? `答完 ${getLabel(rule.anchor)} 后` : ''
  switch (rule.action) {
    case SurveyLogicActionEnum.JUMP:
      return `${when}${anchor}跳转到 ${getLabel(rule.targets?.[0])}`
    case SurveyLogicActionEnum.FINISH_VALID:
      return `${when}${anchor}提前结束，答卷计为有效`
    default:
      return `${when}${anchor}结束作答，答卷标记为甄别淘汰`
  }
}

/** 描述一处引用，以及清除后的结果 */
export function describeReference(
  reference: SurveyReference,
  logicRules: SurveyLogicRule[],
  labels: Map<string, string>
): { text: string; effect: string } {
  const label = labels.get(reference.questionKey) ?? reference.questionKey
  const owner = labels.get(reference.ownerKey ?? '') ?? ''
  const ruleName = `第 ${logicRules.findIndex((rule) => rule.id === reference.ruleId) + 1} 条逻辑`
  switch (reference.kind) {
    case 'condition':
      return {
        text: `${ruleName}以 ${label} 为条件`,
        effect: '移除失效的条件，没有剩余条件时删除规则'
      }
    case 'anchor':
      return {
        text: `${ruleName}由 ${label} 触发`,
        effect: '改为由最后一个条件题触发，无法触发时删除规则'
      }
    case 'target':
      return {
        text: `${ruleName}的目标是 ${label}`,
        effect: '移除目标，没有剩余目标时删除规则'
      }
    case 'carry':
      return {
        text: `${ruleName}关联了 ${label} 的选项`,
        effect: '删除选项关联，选项保留'
      }
    case 'formula':
      return {
        text: `${owner} 的公式引用了 ${label}`,
        effect: '不能自动修改，请先调整公式'
      }
    case 'piping':
      return {
        text: `${owner} 的文案引用了 ${label}`,
        effect: '从文案中移除引用'
      }
    case 'evaluation':
      return {
        text: `测评对 ${label} 计分`,
        effect: '移除对应的计分'
      }
    case 'ocr':
      return {
        text: `${owner} 的 OCR 识别结果回填到 ${label}`,
        effect: '移除对应的回填字段'
      }
  }
}
