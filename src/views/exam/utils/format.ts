import type { ExamQuestionOption } from '@/api/exam/question'

import { ExamJudgeAnswerOptions, ExamQuestionTypeEnum } from '@/utils/constants'

/** 前三名的标签颜色，依次为金、银、铜 */
export const ExamRankColors: Record<number, string> = {
  1: '#b8860b',
  2: '#7d8790',
  3: '#a0522d'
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

/** 格式化权重的后缀；没有配置权重时为空 */
export function formatWeight(weight?: number) {
  return weight === undefined ? '' : `（权重 ${weight}）`
}

/** 格式化关键词：同义词用斜杠分隔，并附加权重 */
export function formatKeyword(keyword: string, weight?: number) {
  return `${keyword.split('|').join(' / ')}${formatWeight(weight)}`
}

/** 格式化百分比；没有数据时为空 */
export function formatRate(value?: number | null) {
  return value === undefined || value === null ? '' : `${value}%`
}

/** 格式化作答用时，如 12 分 30 秒；没有数据时为空 */
export function formatUsedTime(seconds?: number | null) {
  if (seconds === undefined || seconds === null) {
    return ''
  }
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const parts = [`${seconds % 60} 秒`]
  if (hours > 0 || minutes > 0) {
    parts.unshift(`${minutes} 分`)
  }
  if (hours > 0) {
    parts.unshift(`${hours} 小时`)
  }
  return parts.join(' ')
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
