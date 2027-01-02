import type {
  SurveyAxis,
  SurveyEvaluationConfig,
  SurveyEvaluationLevel,
  SurveyLogicRule,
  SurveyOcrMapping,
  SurveyOption,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/types'

import type { SurveyKeyFactory } from '../../schema'

import { cloneDeep } from '@/utils'
import { SurveyLogicActionEnum } from '@/utils/constants'

import {
  asKeys,
  createSurveyKey,
  getConditionValueKeys,
  getQuestionMap,
  isChoiceType,
  isDynamicOption,
  remapFormula,
  remapPiping
} from '../../schema'

/**
 * 替换选择题默认值中的选项 Key；全部未变化时返回原值，没有剩余选项时返回 undefined
 *
 * @param value 默认值，单选为选项 Key，多选为选项 Key 数组
 * @param mapper 返回新的 Key；返回 undefined 时去掉该选项
 */
export function mapDefaultKeys(
  value: unknown,
  mapper: (key: string) => string | undefined
): unknown {
  if (!Array.isArray(value)) {
    return typeof value === 'string' ? mapper(value) : undefined
  }
  const keys = asKeys(value).flatMap((key) => mapper(key) ?? [])
  if (keys.length === value.length && keys.every((key, index) => key === value[index])) {
    return value
  }
  return keys.length > 0 ? keys : undefined
}

/**
 * 重新生成问卷内容的全部 Key，并同步逻辑、公式、Piping、OCR 字段映射与测评中的引用
 *
 * 题目 Key 与选项、行、列等子 Key 各用一份新旧对应；子 Key 相同的始终映射为相同的新 Key，
 * 选项关联依赖的「同源共用 Key」关系因此得以保留。题目之间、同一列表之内重复的 Key 视为错误数据，
 * 第一个沿用对应关系，其余各自生成新 Key。动态选项的 Key 是字典或接口的原值，连同对它的引用都保持不变
 *
 * @param schema 问卷内容，不会被修改
 * @param createKey Key 生成函数
 */
export function remapSchemaKeys(
  schema: SurveySchema,
  createKey: SurveyKeyFactory = createSurveyKey
): SurveySchema {
  const result = cloneDeep(schema)
  const questionKeys = new Map<string, string>()
  const subKeys = new Map<string, string>()
  const usedKeys = new Set<string>()

  const newKey = (prefix: string): string => {
    let key = createKey(prefix)
    while (usedKeys.has(key)) {
      key = createKey(prefix)
    }
    usedKeys.add(key)
    return key
  }
  /** 为旧 Key 生成新 Key，已有对应关系时沿用 */
  const collectKey = (keyMap: Map<string, string>, key: string, prefix: string) => {
    if (!keyMap.has(key)) {
      keyMap.set(key, newKey(prefix))
    }
  }
  const mapQuestionKey = (key: string) => questionKeys.get(key) ?? key
  const mapSubKey = (key: string) => subKeys.get(key) ?? key
  /** 替换节点自身的 Key；列表中重复出现的使用独立的新 Key */
  const replaceKey = (
    keyMap: Map<string, string>,
    key: string,
    prefix: string,
    replacedKeys: Set<string>
  ): string => {
    const next = replacedKeys.has(key) ? newKey(prefix) : (keyMap.get(key) ?? key)
    replacedKeys.add(key)
    return next
  }

  const collectOptions = (options?: SurveyOption[]) => {
    options?.forEach((option) => {
      collectKey(subKeys, option.key, 'o_')
      collectOptions(option.children)
    })
  }
  const collectAxes = (axes: SurveyAxis[] | undefined, prefix: string) => {
    axes?.forEach((axis) => {
      collectKey(subKeys, axis.key, prefix)
      collectOptions(axis.options)
    })
  }
  const collectSubKeys = (question: SurveyQuestion) => {
    if (!isDynamicOption(question)) {
      collectOptions(question.options)
    }
    collectAxes(question.rows, 'r_')
    collectAxes(question.cols, 'c_')
    collectAxes(question.blanks, 'b_')
    question.children?.forEach((child) => {
      collectKey(subKeys, child.key, 'q_')
      collectSubKeys(child)
    })
  }

  /** 替换文案中的题目引用 */
  const remapText = <T extends string | undefined>(text: T): T =>
    (text ? remapPiping(text, questionKeys) : text) as T
  const remapOptions = (options?: SurveyOption[], replacedKeys = new Set<string>()) => {
    options?.forEach((option) => {
      option.key = replaceKey(subKeys, option.key, 'o_', replacedKeys)
      option.label = remapText(option.label)
      remapOptions(option.children, replacedKeys)
    })
  }
  const remapAxes = (axes: SurveyAxis[] | undefined, prefix: string) => {
    const replacedKeys = new Set<string>()
    axes?.forEach((axis) => {
      axis.key = replaceKey(subKeys, axis.key, prefix, replacedKeys)
      axis.label = remapText(axis.label)
      remapOptions(axis.options)
    })
  }
  const remapQuestion = (question: SurveyQuestion, key: string) => {
    question.key = key
    question.title = remapText(question.title)
    if (question.description) {
      question.description = remapText(question.description)
    }
    if (!isDynamicOption(question)) {
      remapOptions(question.options)
    }
    remapAxes(question.rows, 'r_')
    remapAxes(question.cols, 'c_')
    remapAxes(question.blanks, 'b_')
    const childKeys = new Set<string>()
    question.children?.forEach((child) =>
      remapQuestion(child, replaceKey(subKeys, child.key, 'q_', childKeys))
    )
    const props = question.props
    if (typeof props?.expression === 'string') {
      props.expression = remapFormula(props.expression, questionKeys, subKeys)
    }
    if (props?.defaultValue && isChoiceType(question.type) && !isDynamicOption(question)) {
      props.defaultValue = mapDefaultKeys(props.defaultValue, mapSubKey)
    }
    // 单独复制题目时，回填到其它题目的映射保持不变
    props?.ocr?.mappings?.forEach((mapping: SurveyOcrMapping) => {
      mapping.targetKey = mapQuestionKey(mapping.targetKey)
    })
    for (const name of ['content', 'template', 'lowText', 'highText']) {
      if (typeof props?.[name] === 'string') {
        props[name] = remapText(props[name])
      }
    }
  }

  // 1. 建立新旧对应；原题目用于判断条件值是否为 Key，须在改写之前取
  const questionMap = getQuestionMap(schema)
  result.questions.forEach((question) => {
    collectKey(questionKeys, question.key, 'q_')
    collectSubKeys(question)
  })

  /** 条件值、期望答案是否为选项或列的 Key；文本、数字题的值即使与某个 Key 相同也不能改写 */
  const isKeyValued = (questionKey: string, colKey?: string) => {
    const question = questionMap.get(questionKey)
    return (
      !!question && !isDynamicOption(question) && getConditionValueKeys(question, colKey) !== null
    )
  }
  const mapValue = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(mapValue)
      : typeof value === 'string'
        ? mapSubKey(value)
        : value

  const remapRule = (rule: SurveyLogicRule) => {
    rule.id = newKey('l_')
    const setValueQuestion =
      rule.action === SurveyLogicActionEnum.SET_VALUE
        ? questionMap.get(rule.targetQuestionKey ?? '')
        : undefined
    if (rule.targets) {
      rule.targets = rule.targets.map(mapQuestionKey)
    }
    for (const name of ['anchor', 'sourceQuestionKey', 'targetQuestionKey'] as const) {
      const key = rule[name]
      if (key) {
        rule[name] = mapQuestionKey(key)
      }
    }
    if (setValueQuestion && !isDynamicOption(setValueQuestion) && rule.setValue?.keys) {
      rule.setValue.keys = asKeys(rule.setValue.keys).map(mapSubKey)
    }
    rule.conditions?.forEach((condition) => {
      if (isKeyValued(condition.questionKey, condition.colKey)) {
        condition.value = mapValue(condition.value)
      }
      condition.questionKey = mapQuestionKey(condition.questionKey)
      if (condition.rowKey) {
        condition.rowKey = mapSubKey(condition.rowKey)
      }
      if (condition.colKey) {
        condition.colKey = mapSubKey(condition.colKey)
      }
    })
  }

  const remapLevels = (levels?: SurveyEvaluationLevel[]) => {
    levels?.forEach((level) => {
      level.key = newKey('v_')
    })
  }
  const remapEvaluation = (evaluation: SurveyEvaluationConfig) => {
    const dimensionKeys = new Map<string, string>()
    evaluation.dimensions?.forEach((dimension) => {
      collectKey(dimensionKeys, dimension.key, 'd_')
      dimension.key = dimensionKeys.get(dimension.key) ?? dimension.key
      remapLevels(dimension.levels)
    })
    remapLevels(evaluation.levels)
    evaluation.items?.forEach((item) => {
      item.questionKey = mapQuestionKey(item.questionKey)
      if (item.dimensionKey) {
        item.dimensionKey = dimensionKeys.get(item.dimensionKey) ?? item.dimensionKey
      }
      if (item.correctKeys) {
        item.correctKeys = item.correctKeys.map(mapSubKey)
      }
      if (item.scores) {
        item.scores = Object.fromEntries(
          Object.entries(item.scores).map(([key, score]) => [mapSubKey(key), score])
        )
      }
    })
  }

  // 2. 改写规则
  result.logicRules?.forEach(remapRule)
  if (result.evaluation) {
    remapEvaluation(result.evaluation)
  }
  // 3. 改写题目
  const replacedKeys = new Set<string>()
  result.questions.forEach((question) =>
    remapQuestion(question, replaceKey(questionKeys, question.key, 'q_', replacedKeys))
  )
  if (result.style?.fixedQuestionKeys) {
    result.style.fixedQuestionKeys = result.style.fixedQuestionKeys.map(mapQuestionKey)
  }
  if (result.welcome) {
    result.welcome = remapText(result.welcome)
  }
  return result
}
