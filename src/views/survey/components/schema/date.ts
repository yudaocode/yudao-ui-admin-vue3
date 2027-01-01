import type { SurveyQuestion } from '@/api/survey/types'

import dayjs from 'dayjs'

import { SurveyDateGranularityEnum, SurveyDateGranularityOptions } from '@/utils/constants'
import { isDateString, isTime } from '@/utils/validator'

const DATE_LENGTH = 10 // YYYY-MM-DD 的长度

/** 获取日期题的填写粒度，未设置或不支持时按年月日处理 */
export function getDateGranularity(question: SurveyQuestion): string {
  const granularity = question.props?.granularity
  return SurveyDateGranularityOptions.some((item) => item.value === granularity)
    ? granularity
    : SurveyDateGranularityEnum.DATE
}

/** 获取填写粒度对应的日期格式 */
export function getDateFormat(granularity: string): string {
  return (
    SurveyDateGranularityOptions.find((item) => item.value === granularity)?.format ?? 'YYYY-MM-DD'
  )
}

/** 是否为真实存在的日期，格式由填写粒度决定 */
export function isSurveyDate(text: string, granularity: string): boolean {
  if (text.length !== getDateFormat(granularity).length) {
    return false
  }
  switch (granularity) {
    case SurveyDateGranularityEnum.YEAR:
      return isDateString(`${text}-01-01`)
    case SurveyDateGranularityEnum.MONTH:
      return isDateString(`${text}-01`)
    case SurveyDateGranularityEnum.DATETIME:
      return (
        isDateString(text.slice(0, DATE_LENGTH)) &&
        text.charAt(DATE_LENGTH) === ' ' &&
        isTime(text.slice(DATE_LENGTH + 1))
      )
    default:
      return isDateString(text)
  }
}

/**
 * 比较两个日期的先后；粒度不同时只比较两者共有的部分，例如 2026-01-31 与 2026-01-31 09:30:00 视为相同
 *
 * @returns 负数、0、正数分别表示早于、相同、晚于
 */
export function compareSurveyDate(date: string, other: string): number {
  const length = Math.min(date.length, other.length)
  const left = date.slice(0, length)
  const right = other.slice(0, length)
  return left === right ? 0 : left < right ? -1 : 1
}

/** 计算两个日期相差的天数；按 UTC 计算，不受夏令时影响 */
export function getDateSpanDays(start: string, end: string): number {
  return dayjs(`${end}T00:00:00Z`).diff(dayjs(`${start}T00:00:00Z`), 'millisecond') / 86400000
}

/**
 * 把日期转为另一填写粒度的写法；无法识别时返回 undefined
 *
 * @param text 日期，可以是任一填写粒度
 * @param granularity 目标填写粒度
 * @param isEnd 补齐缺少的部分时，是否取该时段的最后一刻
 */
export function convertSurveyDate(
  text: string,
  granularity: string,
  isEnd = false
): string | undefined {
  const source = SurveyDateGranularityOptions.find((item) => isSurveyDate(text, item.value))
  if (!source) {
    return undefined
  }
  const date = dayjs(text.padEnd(DATE_LENGTH, '-01'))
  const unit = source.value === SurveyDateGranularityEnum.DATETIME ? 'second' : source.value
  return (isEnd ? date.endOf(unit) : date).format(getDateFormat(granularity))
}
