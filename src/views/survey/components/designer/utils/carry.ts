import type { SurveyLogicRule, SurveyQuestion, SurveySchema } from '@/api/survey/types'

import type { SurveyReference } from './references'

import { SurveyLogicActionEnum } from '@/utils/constants'

import { getQuestionMap, isDynamicOption, isFixedMatrixType } from '../../schema'
import { isSameOptionSource } from './option-source'
import { mapList, patchObject } from './question'
import { clearReferences, getReferenceId, getSubKeyReferences } from './references'

/** 目标题中失去同步来源的项 */
export interface DetachedCarry {
  questionKey: string // 目标题
  subKeys: string[] // 失去来源的选项或矩阵行
}

/** 是否为指向目标题的选项关联 */
function isCarryTo(rule: SurveyLogicRule, targetKey: string): boolean {
  return rule.action === SurveyLogicActionEnum.SHOW_OPTIONS && rule.targetQuestionKey === targetKey
}

/** 获取目标题全部来源的选项 Key */
function getSourceKeys(
  logicRules: SurveyLogicRule[],
  targetKey: string,
  questionMap: Map<string, SurveyQuestion>
): Set<string> {
  const keys = logicRules
    .filter((rule) => isCarryTo(rule, targetKey))
    .flatMap((rule) => questionMap.get(rule.sourceQuestionKey ?? '')?.options ?? [])
    .map((option) => option.key)
  return new Set(keys)
}

/** 获取目标题受选项关联控制的一方：固定行矩阵为行，其余为选项 */
function getItemKeys(question: SurveyQuestion): string[] {
  const items: { key: string }[] =
    (isFixedMatrixType(question.type) ? question.rows : question.options) ?? []
  return items.map((item) => item.key)
}

/** 移除目标题的选项或矩阵行 */
function removeItems(question: SurveyQuestion, subKeys: string[]): SurveyQuestion {
  if (isFixedMatrixType(question.type)) {
    return patchObject(question, {
      rows: question.rows?.filter((row) => !subKeys.includes(row.key))
    })
  }
  return patchObject(question, {
    options: question.options?.filter((option) => !subKeys.includes(option.key))
  })
}

/**
 * 获取修改后失去同步来源的项
 *
 * 目标题仍有选项关联时，这些项不再属于任何源题，会变成始终显示的固定项；
 * 没有其它关联的目标题恢复为普通题目，保留全部选项；全部项都失去来源时同样保留，避免目标题没有选项。
 * 动态选项由来源决定，不需要移除
 *
 * @param previous 修改前的内容
 * @param next 修改后的内容，选项 Key 尚未重新生成
 * @param ignoredKey 不检查的目标题
 */
export function getDetachedCarries(
  previous: SurveySchema,
  next: SurveySchema,
  ignoredKey?: string
): DetachedCarry[] {
  const result: DetachedCarry[] = []
  const previousMap = getQuestionMap(previous)
  const nextMap = new Map(getQuestionMap(next))
  for (const question of next.questions) {
    if (
      question.key === ignoredKey ||
      isDynamicOption(question) ||
      !next.logicRules.some((rule) => isCarryTo(rule, question.key))
    ) {
      continue
    }
    const previousKeys = getSourceKeys(previous.logicRules, question.key, previousMap)
    const nextKeys = getSourceKeys(next.logicRules, question.key, nextMap)
    const itemKeys = getItemKeys(question)
    const subKeys = itemKeys.filter((key) => previousKeys.has(key) && !nextKeys.has(key))
    if (subKeys.length > 0 && subKeys.length < itemKeys.length) {
      result.push({ questionKey: question.key, subKeys })
      // 该题也可能是后面题目的源题，按移除后的选项继续检查
      nextMap.set(question.key, removeItems(question, subKeys))
    }
  }
  return result
}

/** 获取与题目有关且已失效的选项关联：任一方是动态选项时，两题必须使用相同的来源，否则选项 Key 对不上 */
export function getBrokenCarries(schema: SurveySchema, questionKey: string): SurveyReference[] {
  const questionMap = getQuestionMap(schema)
  return schema.logicRules.flatMap((rule) => {
    const { action, sourceQuestionKey = '', targetQuestionKey = '' } = rule
    if (
      action !== SurveyLogicActionEnum.SHOW_OPTIONS ||
      ![sourceQuestionKey, targetQuestionKey].includes(questionKey)
    ) {
      return []
    }
    const source = questionMap.get(sourceQuestionKey)
    const target = questionMap.get(targetQuestionKey)
    return source && target && !isSameOptionSource(source, target)
      ? [{ kind: 'carry' as const, questionKey, subKeys: [], ruleId: rule.id }]
      : []
  })
}

/** 合并失去来源的项受到的引用；随本次修改一同删除的题目与规则不算 */
export function mergeDetachedReferences(
  references: SurveyReference[],
  items: DetachedCarry[],
  previous: SurveySchema,
  next: SurveySchema
): SurveyReference[] {
  const ids = new Set(references.map(getReferenceId))
  const questionKeys = new Set(next.questions.map((question) => question.key))
  const ruleIds = new Set(next.logicRules.map((rule) => rule.id))
  const others = items
    .flatMap(({ questionKey, subKeys }) => getSubKeyReferences(previous, questionKey, subKeys))
    .filter(
      (reference) =>
        !ids.has(getReferenceId(reference)) &&
        (!reference.ownerKey || questionKeys.has(reference.ownerKey)) &&
        (!reference.ruleId || ruleIds.has(reference.ruleId))
    )
  return [...references, ...others]
}

/** 移除失去来源的项，并清除对它们的引用 */
export function removeDetachedItems(schema: SurveySchema, items: DetachedCarry[]): SurveySchema {
  return items.reduce((result, { questionKey, subKeys }) => {
    const references = getSubKeyReferences(result, questionKey, subKeys)
    const cleared = clearReferences(result, references, subKeys)
    return {
      ...cleared,
      questions: mapList(cleared.questions, (question) =>
        question.key === questionKey ? removeItems(question, subKeys) : question
      )
    }
  }, schema)
}
