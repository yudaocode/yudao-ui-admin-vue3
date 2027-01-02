import type {
  SurveyLogicCondition,
  SurveyLogicRule,
  SurveyOption,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/types'

import { SurveyLogicActionEnum, SurveyQuestionTypeEnum } from '@/utils/constants'

import {
  asKeys,
  createSurveyKey,
  getAnchorIndex,
  getConditionValueKeys,
  getKeys,
  getNestedKeys,
  getOcrConfig,
  getQuestionMap,
  getQuestionOrderMap,
  isChoiceType,
  isDynamicOption,
  isFlowAction,
  parseFormulaReferences,
  parsePipingReferences,
  remapFormula
} from '../../schema'
import { filterOcrMappings } from './ocr'
import { mapList, mapQuestionTexts, patchObject } from './question'
import { mapDefaultKeys } from './remap'

/** 引用方式 */
export type SurveyReferenceKind =
  | 'condition' // 逻辑条件
  | 'anchor' // 跳转、结束规则的触发题
  | 'target' // 显示、跳转规则的目标题
  | 'carry' // 选项关联的源题或目标题
  | 'formula' // 公式
  | 'piping' // 文案引用
  | 'evaluation' // 测评计分
  | 'ocr' // OCR 字段回填

/** 对题目的一处引用 */
export interface SurveyReference {
  kind: SurveyReferenceKind // 引用方式
  questionKey: string // 被引用的题目
  subKeys: string[] // 引用到的选项、行、列、填空项或子题
  ownerKey?: string // 公式、文案、OCR 配置所在的题目
  ruleId?: string // 逻辑规则编号
  index?: number // 条件在规则中的下标
}

/** 获取条件值中的选项 Key；条件值不是 Key 时返回空数组 */
function getValueKeys(question: SurveyQuestion | undefined, condition: SurveyLogicCondition) {
  if (!question || getConditionValueKeys(question, condition.colKey) === null) {
    return []
  }
  return asKeys(Array.isArray(condition.value) ? condition.value : [condition.value])
}

/** 获取规则的目标题；赋值规则只有一个目标题 */
function getTargetKeys(rule?: SurveyLogicRule): string[] {
  if (rule?.action === SurveyLogicActionEnum.SET_VALUE) {
    return rule.targetQuestionKey ? [rule.targetQuestionKey] : []
  }
  return rule?.targets ?? []
}

/** 获取题目文案引用的题目 Key */
function getPipingKeys(question: SurveyQuestion): string[] {
  const keys = new Set<string>()
  mapQuestionTexts(question, (text) => {
    parsePipingReferences(text).forEach((key) => keys.add(key))
    return text
  })
  return [...keys]
}

/** 收集逻辑、公式、文案、OCR 配置与测评中的全部引用 */
function collectReferences(schema: SurveySchema): SurveyReference[] {
  const result: SurveyReference[] = []
  const questionMap = getQuestionMap(schema)
  for (const rule of schema.logicRules) {
    const ruleId = rule.id
    if (rule.action === SurveyLogicActionEnum.SHOW_OPTIONS) {
      for (const questionKey of [rule.sourceQuestionKey, rule.targetQuestionKey]) {
        if (questionKey) {
          result.push({ kind: 'carry', questionKey, subKeys: [], ruleId })
        }
      }
      continue
    }
    rule.conditions?.forEach((condition, index) => {
      const { questionKey, rowKey, colKey } = condition
      const axisKeys = [rowKey, colKey].filter((key): key is string => !!key)
      const subKeys = [...axisKeys, ...getValueKeys(questionMap.get(questionKey), condition)]
      result.push({ kind: 'condition', questionKey, subKeys, ruleId, index })
    })
    if (rule.anchor) {
      result.push({ kind: 'anchor', questionKey: rule.anchor, subKeys: [], ruleId })
    }
    getTargetKeys(rule).forEach((questionKey) => {
      result.push({ kind: 'target', questionKey, subKeys: asKeys(rule.setValue?.keys), ruleId })
    })
  }
  for (const question of schema.questions) {
    const ownerKey = question.key
    if (question.type === SurveyQuestionTypeEnum.FORMULA) {
      for (const [questionKey, subKeys] of getFormulaKeys(question)) {
        result.push({ kind: 'formula', questionKey, subKeys: [...subKeys], ownerKey })
      }
    }
    for (const questionKey of getPipingKeys(question)) {
      result.push({ kind: 'piping', questionKey, subKeys: [], ownerKey })
    }
    for (const { targetKey } of getOcrConfig(question)?.mappings ?? []) {
      result.push({ kind: 'ocr', questionKey: targetKey, subKeys: [], ownerKey })
    }
  }
  schema.evaluation?.items?.forEach(({ questionKey, scores, correctKeys }) => {
    const subKeys = [...Object.keys(scores ?? {}), ...(correctKeys ?? [])]
    result.push({ kind: 'evaluation', questionKey, subKeys })
  })
  return result
}

/** 获取公式 */
function getExpression(question: SurveyQuestion): string {
  const expression = question.props?.expression
  return typeof expression === 'string' ? expression : ''
}

/** 获取公式引用的题目 Key → 子 Key；多次引用同一题时合并 */
function getFormulaKeys(question: SurveyQuestion): Map<string, Set<string>> {
  const result = new Map<string, Set<string>>()
  for (const { questionKey, subKeys } of parseFormulaReferences(getExpression(question))) {
    result.set(questionKey, new Set([...(result.get(questionKey) ?? []), ...subKeys]))
  }
  return result
}

/** 删除题目会影响的引用；一同删除的题目自身的公式、文案与 OCR 配置不算 */
export function getRemovalReferences(schema: SurveySchema, keys: string[]): SurveyReference[] {
  return collectReferences(schema).filter(
    (reference) =>
      keys.includes(reference.questionKey) &&
      !(reference.ownerKey && keys.includes(reference.ownerKey))
  )
}

/** 删除选项、行、列、填空项或子题会影响的引用 */
export function getSubKeyReferences(
  schema: SurveySchema,
  questionKey: string,
  subKeys: string[]
): SurveyReference[] {
  return collectReferences(schema).filter(
    (reference) =>
      reference.questionKey === questionKey &&
      reference.subKeys.some((subKey) => subKeys.includes(subKey))
  )
}

/** 引用的唯一标识，用于比较改动前后的冲突 */
export function getReferenceId(reference: SurveyReference): string {
  const { kind, questionKey, ownerKey, ruleId, index } = reference
  return [kind, questionKey, ownerKey, ruleId, index].join('|')
}

/** 获取顺序错误的引用：条件、源题、公式与文案只能引用前面的题目，跳转只能向后 */
function getOrderConflicts(schema: SurveySchema): SurveyReference[] {
  const orderMap = getQuestionOrderMap(schema.questions)
  const getOrder = (key?: string) => orderMap.get(key ?? '')
  const ruleMap = new Map(schema.logicRules.map((rule) => [rule.id, rule]))
  return collectReferences(schema).filter((reference) => {
    const order = getOrder(reference.questionKey)
    if (order === undefined) {
      return false
    }
    if (reference.kind === 'ocr') {
      return false // 识别结果可以回填到任意位置的题目
    }
    if (reference.ownerKey) {
      return order >= (getOrder(reference.ownerKey) ?? -1)
    }
    const rule = ruleMap.get(reference.ruleId ?? '')
    switch (reference.kind) {
      case 'condition':
        return (
          (rule?.action === SurveyLogicActionEnum.SHOW ||
            rule?.action === SurveyLogicActionEnum.SET_VALUE) &&
          getTargetKeys(rule).some((target) => order >= (getOrder(target) ?? Infinity))
        )
      case 'anchor':
        return !!rule?.conditions?.some(
          (condition) => (getOrder(condition.questionKey) ?? -1) > order
        )
      case 'target': {
        const anchorOrder =
          rule && rule.action === SurveyLogicActionEnum.JUMP && getAnchorIndex(rule, orderMap)
        return typeof anchorOrder === 'number' && order <= anchorOrder
      }
      case 'carry': {
        const targetOrder = getOrder(rule?.targetQuestionKey)
        const isSource = reference.questionKey === rule?.sourceQuestionKey
        return isSource && targetOrder !== undefined && order >= targetOrder
      }
      default:
        return false
    }
  })
}

/**
 * 获取调整题序后新产生的冲突
 *
 * 显示、赋值规则的条件题与目标题都可能是被移动的题目，优先处理被移动的一方，减少连带影响
 */
export function getMoveConflicts(
  schema: SurveySchema,
  questions: SurveyQuestion[],
  movedKeys: string[]
): SurveyReference[] {
  const oldIds = new Set(getOrderConflicts(schema).map(getReferenceId))
  const next = { ...schema, questions }
  const conflicts = getOrderConflicts(next).filter(
    (reference) => !oldIds.has(getReferenceId(reference))
  )
  const orderMap = getQuestionOrderMap(questions)
  const result: SurveyReference[] = []
  for (const conflict of conflicts) {
    const rule = schema.logicRules.find((item) => item.id === conflict.ruleId)
    if (conflict.kind !== 'condition' || movedKeys.includes(conflict.questionKey)) {
      result.push(conflict)
      continue
    }
    const order = orderMap.get(conflict.questionKey) ?? -1
    for (const target of getTargetKeys(rule)) {
      if (movedKeys.includes(target) && order >= (orderMap.get(target) ?? Infinity)) {
        result.push({ kind: 'target', questionKey: target, subKeys: [], ruleId: conflict.ruleId })
      }
    }
  }
  const ids = result.map(getReferenceId)
  return result.filter((_, index) => ids.indexOf(ids[index]) === index)
}

/** 移除条件值中的指定 Key；整个条件失效时返回 null */
function clearConditionKeys(
  condition: SurveyLogicCondition,
  subKeys: string[]
): SurveyLogicCondition | null {
  const { rowKey, colKey, value } = condition
  if ([rowKey, colKey].some((key) => key && subKeys.includes(key)) || !Array.isArray(value)) {
    return null
  }
  const rest = value.filter((item) => !subKeys.includes(item))
  return rest.length > 0 ? { ...condition, value: rest } : null
}

/** 清理单条规则；规则不再成立时返回 null */
function clearRule(
  rule: SurveyLogicRule,
  references: SurveyReference[],
  subKeys: string[] | undefined,
  orderMap: Map<string, number>
): SurveyLogicRule | null {
  if (references.some((reference) => reference.kind === 'carry')) {
    return null
  }
  // 1. 条件；全部条件失效后规则会无条件成立，因此整条删除
  const indexes = references
    .filter((reference) => reference.kind === 'condition')
    .map((reference) => reference.index)
  const conditions = (rule.conditions ?? [])
    .map((condition, index) => {
      if (!indexes.includes(index)) {
        return condition
      }
      return subKeys ? clearConditionKeys(condition, subKeys) : null
    })
    .filter((condition): condition is SurveyLogicCondition => !!condition)
  if (rule.conditions?.length && conditions.length === 0) {
    return null
  }
  // 2. 触发题与目标题
  const result: SurveyLogicRule = { ...rule }
  if (rule.conditions) {
    result.conditions = conditions
  }
  if (references.some((reference) => reference.kind === 'anchor')) {
    delete result.anchor
  }
  const removedTargets = references
    .filter((reference) => reference.kind === 'target')
    .map((reference) => reference.questionKey)
  if (rule.targets) {
    result.targets = rule.targets.filter((target) => !removedTargets.includes(target))
  }
  if (
    (rule.action === SurveyLogicActionEnum.SHOW || rule.action === SurveyLogicActionEnum.JUMP) &&
    !result.targets?.length
  ) {
    return null
  }
  if (rule.action === SurveyLogicActionEnum.SET_VALUE && removedTargets.length > 0) {
    // 赋值内容中的选项被删除时只移除该选项，没有剩余选项或目标题不可用时删除规则
    const keys = subKeys ? asKeys(rule.setValue?.keys).filter((key) => !subKeys.includes(key)) : []
    if (keys.length === 0) {
      return null
    }
    result.setValue = { ...rule.setValue, keys }
  }
  // 3. 触发题改为默认值后，跳转目标可能不再位于其后
  if (isFlowAction(rule.action)) {
    const anchorOrder = getAnchorIndex(result, orderMap)
    const targetOrder = orderMap.get(result.targets?.[0] ?? '')
    if (anchorOrder === undefined) {
      return null
    }
    if (
      rule.action === SurveyLogicActionEnum.JUMP &&
      targetOrder !== undefined &&
      targetOrder <= anchorOrder
    ) {
      return null
    }
  }
  return result
}

/** 去掉文案中对指定题目的引用 */
function clearPiping(question: SurveyQuestion, keys: string[]): SurveyQuestion {
  return mapQuestionTexts(question, (text) =>
    keys.reduce((result, key) => result.split(`{{${key}}}`).join(''), text)
  )
}

/**
 * 清除引用
 *
 * 公式不自动改写，否则会得到含义不同的计算结果，须由用户修改后再继续
 *
 * @param schema 题目顺序已调整、题目尚未删除的内容
 * @param references 需要清除的引用
 * @param subKeys 被删除的选项、行、列等；为空表示整题的引用都失效
 */
export function clearReferences(
  schema: SurveySchema,
  references: SurveyReference[],
  subKeys?: string[]
): SurveySchema {
  if (references.length === 0) {
    return schema
  }
  const orderMap = getQuestionOrderMap(schema.questions)
  const evaluationKeys = references
    .filter((reference) => reference.kind === 'evaluation')
    .map((reference) => reference.questionKey)
  const result: SurveySchema = {
    ...schema,
    logicRules: schema.logicRules.flatMap((rule) => {
      const items = references.filter((reference) => reference.ruleId === rule.id)
      const next = items.length > 0 ? clearRule(rule, items, subKeys, orderMap) : rule
      return next ? [next] : []
    }),
    questions: mapList(schema.questions, (question) => {
      const items = references.filter((reference) => reference.ownerKey === question.key)
      const getKindKeys = (kind: SurveyReferenceKind) =>
        items.filter((item) => item.kind === kind).map((item) => item.questionKey)
      const pipingKeys = getKindKeys('piping')
      const ocrKeys = getKindKeys('ocr')
      return filterOcrMappings(
        pipingKeys.length > 0 ? clearPiping(question, pipingKeys) : question,
        (mapping) => !ocrKeys.includes(mapping.targetKey)
      )
    })
  }
  if (schema.evaluation && evaluationKeys.length > 0) {
    const items = schema.evaluation.items.flatMap((item) => {
      if (!evaluationKeys.includes(item.questionKey)) {
        return [item]
      }
      if (!subKeys) {
        return []
      }
      const scores =
        item.scores &&
        Object.fromEntries(Object.entries(item.scores).filter(([key]) => !subKeys.includes(key)))
      const correctKeys = item.correctKeys?.filter((key) => !subKeys.includes(key))
      const empty =
        (scores && Object.keys(scores).length === 0) || (correctKeys && correctKeys.length === 0)
      return empty ? [] : [patchObject(item, { scores, correctKeys })]
    })
    result.evaluation = { ...schema.evaluation, items }
  }
  return result
}

/** 替换题目的选项与矩阵行 Key，并同步逻辑、公式与测评中的引用 */
function remapOptionKeys(
  schema: SurveySchema,
  question: SurveyQuestion,
  keyMap: Map<string, string>
): SurveySchema {
  const questionKeys = new Map([[question.key, question.key]]) // 题目 Key 不变，只替换该题的引用
  const mapKey = (key: string) => keyMap.get(key) ?? key
  const mapOption = (option: SurveyOption): SurveyOption =>
    patchObject(option, {
      key: mapKey(option.key),
      children: mapList(option.children, mapOption)
    })
  const mapProps = (item: SurveyQuestion) =>
    item.props?.defaultValue && isChoiceType(item.type) && !isDynamicOption(item)
      ? patchObject(item.props, { defaultValue: mapDefaultKeys(item.props.defaultValue, mapKey) })
      : item.props
  const mapOptions = (item: SurveyQuestion): SurveyQuestion =>
    patchObject(item, {
      props: mapProps(item),
      options: isDynamicOption(item) ? item.options : mapList(item.options, mapOption),
      rows: mapList(item.rows, (row) => patchObject(row, { key: mapKey(row.key) })),
      cols: mapList(item.cols, (col) =>
        patchObject(col, { options: mapList(col.options, mapOption) })
      ),
      children: mapList(item.children, mapOptions)
    })
  const mapCondition = (condition: SurveyLogicCondition): SurveyLogicCondition => {
    if (condition.questionKey !== question.key) {
      return condition
    }
    const { rowKey, colKey, value } = condition
    const result = patchObject(condition, {
      rowKey: rowKey && mapKey(rowKey),
      colKey: colKey && mapKey(colKey)
    })
    return getValueKeys(question, condition).length > 0
      ? { ...result, value: Array.isArray(value) ? value.map(mapKey) : mapKey(value) }
      : result
  }
  const result: SurveySchema = {
    ...schema,
    questions: mapList(schema.questions, (item) => {
      if (item.key === question.key) {
        return mapOptions(item)
      }
      return item.type === SurveyQuestionTypeEnum.FORMULA && item.props
        ? patchObject(item, {
            props: patchObject(item.props, {
              expression: remapFormula(getExpression(item), questionKeys, keyMap)
            })
          })
        : item
    }),
    logicRules: mapList(schema.logicRules, (rule) =>
      patchObject(rule, {
        conditions: mapList(rule.conditions, mapCondition),
        setValue:
          rule.targetQuestionKey === question.key && rule.setValue?.keys
            ? { ...rule.setValue, keys: asKeys(rule.setValue.keys).map(mapKey) }
            : rule.setValue
      })
    )
  }
  if (schema.evaluation) {
    const items = mapList(schema.evaluation.items, (item) =>
      item.questionKey === question.key
        ? patchObject(item, {
            correctKeys: item.correctKeys?.map(mapKey),
            scores:
              item.scores &&
              Object.fromEntries(
                Object.entries(item.scores).map(([key, score]) => [mapKey(key), score])
              )
          })
        : item
    )
    result.evaluation = { ...schema.evaluation, items }
  }
  return result
}

/** 获取题目、矩阵列与子题的全部选项 Key；动态选项的 Key 是外部的原值，可以重复，不计入 */
function getOptionKeys(question: SurveyQuestion): string[] {
  return [
    ...(isDynamicOption(question) ? [] : getNestedKeys(question.options)),
    ...(question.cols ?? []).flatMap((col) => getNestedKeys(col.options)),
    ...(question.children ?? []).flatMap(getOptionKeys)
  ]
}

/**
 * 选项 Key 只有在选项关联连接的题目之间才能共用；关联解除后，为靠后的题目重新生成
 *
 * 从源题同步的矩阵行沿用选项 Key，也需要检查；行 Key 只要求题内唯一，两题的行之间相同时不处理
 */
export function separateOptionKeys(schema: SurveySchema): SurveySchema {
  // 1. 按选项关联归组
  const groups = new Map<string, string>()
  const findGroup = (key: string) => {
    let group = key
    let parent = groups.get(group)
    while (parent) {
      group = parent
      parent = groups.get(group)
    }
    return group
  }
  for (const { action, sourceQuestionKey, targetQuestionKey } of schema.logicRules) {
    if (action === SurveyLogicActionEnum.SHOW_OPTIONS && sourceQuestionKey && targetQuestionKey) {
      const source = findGroup(sourceQuestionKey)
      const target = findGroup(targetQuestionKey)
      if (source !== target) {
        groups.set(source, target)
      }
    }
  }
  // 2. 与其它组重复的 Key 换新；同组题目共用一份映射，仍然有效的选项关联不会断开
  const owners = new Map<string, { group: string; isOption: boolean }>()
  const keyMaps = new Map<string, Map<string, string>>()
  for (const question of schema.questions) {
    const group = findGroup(question.key)
    const items = [
      ...getOptionKeys(question).map((key) => ({ key, isOption: true })),
      ...getKeys(question.rows).map((key) => ({ key, isOption: false }))
    ]
    for (const { key, isOption } of items) {
      const owner = owners.get(key)
      if (!owner || owner.group === group) {
        owners.set(key, { group, isOption: isOption || !!owner?.isOption })
        continue
      }
      if (!isOption && !owner.isOption) {
        continue
      }
      const keyMap = keyMaps.get(group) ?? new Map<string, string>()
      if (!keyMap.has(key)) {
        keyMap.set(key, createSurveyKey(isOption ? 'o_' : 'r_'))
      }
      keyMaps.set(group, keyMap)
    }
  }
  // 3. 替换组内全部题目，选项与矩阵行共用一份映射
  let result = schema
  for (const question of schema.questions) {
    const keyMap = keyMaps.get(findGroup(question.key))
    if (keyMap && !isDynamicOption(question)) {
      result = remapOptionKeys(result, question, keyMap)
    }
  }
  return result
}
