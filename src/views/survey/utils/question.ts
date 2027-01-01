import type { SurveyQuestion, SurveySchema } from '@/api/survey/types'
import type { SurveySlot } from '@/views/survey/components/schema'

import { toPlainText } from '@/utils'
import { SurveyOptionQuotaTypeEnum } from '@/utils/constants'
import { isAnswerable, isDynamicOption, splitSlotItemKey } from '@/views/survey/components/schema'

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
    const keys = new Set(options.map((option) => option.key))
    const historyOptions = (merged.options ?? []).filter((option) => !keys.has(option.key))
    return historyOptions.length > 0
      ? { ...question, options: [...options, ...historyOptions] }
      : question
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

/** 获取名额的展示名称：选项名、矩阵行列名或预约时段 */
export function getQuotaLabel(slot: SurveySlot, question?: SurveyQuestion): string {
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
