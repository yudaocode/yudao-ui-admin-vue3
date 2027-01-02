import type { SurveyOption, SurveyQuestion, SurveySchema } from '@/api/survey/types'
import type { SurveySlot } from '@/views/survey/components/schema'

import { toPlainText } from '@/utils'
import { SurveyOptionQuotaTypeEnum } from '@/utils/constants'
import {
  isAnswerable,
  isDynamicOption,
  splitCrossKey,
  splitSlotItemKey
} from '@/views/survey/components/schema'

/** 题目选项 */
export interface SurveyQuestionOption {
  key: string // 题目标识
  label: string // 带题号的标题
  question: SurveyQuestion
}

/** 获取可答题的选项，题号按可答题顺序计算，与填报页一致 */
export function getQuestionOptions(
  schema: SurveySchema,
  filter?: (question: SurveyQuestion) => boolean
): SurveyQuestionOption[] {
  return schema.questions
    .filter((question) => isAnswerable(question.type))
    .map((question, index) => ({
      key: question.key,
      label: `${index + 1}. ${toPlainText(question.title)}`,
      question
    }))
    .filter((item) => !filter || filter(item.question))
}

/** 合并历史选项，级联的下级逐层合并；没有新增时返回原列表 */
function mergeOptionList(options: SurveyOption[], history: SurveyOption[]): SurveyOption[] {
  const historyMap = new Map(history.map((option) => [option.key, option]))
  const keys = new Set(options.map((option) => option.key))
  const added = history.filter((option) => !keys.has(option.key))
  let changed = added.length > 0
  const result = options.map((option) => {
    const historyChildren = historyMap.get(option.key)?.children
    if (!historyChildren?.length) {
      return option
    }
    const current = option.children ?? []
    const children = mergeOptionList(current, historyChildren)
    if (children === current) {
      return option
    }
    changed = true
    return {
      ...option,
      children
    }
  })
  return changed ? [...result, ...added] : options
}

/**
 * 补齐动态选项题的历史选项，用于展示答案；版本内容只含当前可用的选项，已停用的从历次版本合并后的题目中取
 *
 * @param question 答卷所属版本的题目
 * @param merged 历次版本合并后的题目
 */
export function mergeHistoryOptions(
  question: SurveyQuestion,
  merged?: SurveyQuestion
): SurveyQuestion {
  if (!merged) {
    return question
  }
  if (isDynamicOption(question)) {
    const options = question.options ?? []
    const mergedOptions = mergeOptionList(options, merged.options ?? [])
    return mergedOptions === options ? question : { ...question, options: mergedOptions }
  }
  if (!question.children?.some(isDynamicOption)) {
    return question
  }
  return {
    ...question,
    children: question.children.map((child) =>
      mergeHistoryOptions(
        child,
        merged.children?.find((item) => item.key === child.key)
      )
    )
  }
}

/** 查找名称，已从草稿移除时显示标识 */
function findLabel(list: { key: string; label: string }[] | undefined, key: string): string {
  const item = list?.find((option) => option.key === key)
  return item ? toPlainText(item.label) : key
}

/** 获取交叉配额的展示名称，例如“城市：北京 × 性别：女” */
function getCrossQuotaLabel(slot: SurveySlot, questions: SurveyQuestionOption[]): string {
  const questionKeys = splitCrossKey(slot.questionKey)
  const optionKeys = splitCrossKey(slot.itemKey)
  if (!questionKeys || !optionKeys) {
    return slot.itemKey
  }
  return questionKeys
    .map((key, index) => {
      const question = questions.find((item) => item.key === key)?.question
      const title = question ? toPlainText(question.title) : key
      return `${title}：${findLabel(question?.options, optionKeys[index])}`
    })
    .join(' × ')
}

/** 获取名额的展示名称：选项名、矩阵行列名、预约时段或交叉配额的组合 */
export function getQuotaLabel(slot: SurveySlot, questions: SurveyQuestionOption[]): string {
  if (slot.type === SurveyOptionQuotaTypeEnum.CROSS) {
    return getCrossQuotaLabel(slot, questions)
  }
  const question = questions.find((item) => item.key === slot.questionKey)?.question
  if (slot.type === SurveyOptionQuotaTypeEnum.OPTION) {
    return findLabel(question?.options, slot.itemKey)
  }
  const parts = splitSlotItemKey(slot.itemKey)
  if (!parts) {
    return slot.itemKey
  }
  const [first, second] = parts
  if (slot.type === SurveyOptionQuotaTypeEnum.MATRIX) {
    return `${findLabel(question?.rows, first)} / ${findLabel(question?.cols, second)}`
  }
  const time = second.replace(/(\d{2})(\d{2})/g, '$1:$2')
  return `${first.slice(0, 4)}-${first.slice(4, 6)}-${first.slice(6)} ${time}`
}
