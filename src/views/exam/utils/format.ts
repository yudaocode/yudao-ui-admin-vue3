import type { ExamQuestionOption } from '@/api/exam/question'

import { ExamJudgeAnswerOptions, ExamQuestionTypeEnum } from '@/utils/constants'

/** 选择器选项排序：启用在前，停用置底；组内保持原顺序 */
// TODO @AI：这个是不是全局已经有了？从 master 分支拉下最新代码，然后看看呢。
export function sortDisabledLast<T>(list: T[], isDisabled: (item: T) => boolean): T[] {
  return [...list.filter((item) => !isDisabled(item)), ...list.filter((item) => isDisabled(item))]
}

/** 获得选项的展示字母：按展示位置从 A 开始编排，与选项标识无关 */
export function getOptionLetter(index: number) {
  return String.fromCharCode(65 + index)
}

/** 格式化选项标识：判断题转为正确、错误；其它按选项的展示位置转为字母 */
export function formatOptionKeys(
  type: number,
  keys?: string[] | null,
  options?: ExamQuestionOption[] | null
) {
  if (type === ExamQuestionTypeEnum.JUDGE) {
    return (keys ?? [])
      .map((key) => ExamJudgeAnswerOptions.find((item) => item.value === key)?.label)
      .join('、')
  }
  return (keys ?? [])
    .map((key) => {
      const index = (options ?? []).findIndex((option) => option.key === key)
      return index === -1 ? key : getOptionLetter(index)
    })
    .sort()
    .join('、')
}

/** 格式化百分比；没有数据时为空 */
export function formatRate(value?: number | null) {
  return value === undefined || value === null ? '' : `${value}%`
}

/** 格式化考生作答：填空题逐空展示，没有填写的空位也列出；简答题只返回正文 */
export function formatUserAnswer(
  type: number,
  userAnswer?: string[] | null,
  options?: ExamQuestionOption[] | null
) {
  const values = userAnswer ?? []
  if (values.every((value) => !value)) {
    return '未作答'
  }
  if (type === ExamQuestionTypeEnum.BLANK) {
    return values.map((value, index) => `第 ${index + 1} 空：${value || '未填写'}`).join('；')
  }
  return type === ExamQuestionTypeEnum.ESSAY ? values[0] : formatOptionKeys(type, values, options)
}
