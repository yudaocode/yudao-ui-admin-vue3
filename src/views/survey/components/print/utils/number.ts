import { formatDecimal, formatPercent, formatRatioAsPercent } from '@/utils'

/** 格式化占比，入参为 0 至 1 的比值；空值返回空串 */
export function formatRate(rate?: number | null, digits = 1): string {
  return rate === null || rate === undefined ? '' : `${formatRatioAsPercent(rate, 1, digits)}%`
}

/** 格式化得分率，入参为 0 至 100 的百分数；空值返回空串 */
export function formatScoreRate(rate?: number | null, digits = 1): string {
  return rate === null || rate === undefined ? '' : `${formatPercent(rate, digits)}%`
}

/** 格式化统计值：最多两位小数并去掉尾零；空值返回空串 */
export function formatStatNumber(value?: number | null): string {
  return value === null || value === undefined ? '' : String(Number(formatDecimal(value)))
}

/** 格式化作答用时，入参单位为秒；空值返回空串 */
export function formatSeconds(seconds?: number | null): string {
  if (seconds === null || seconds === undefined) {
    return ''
  }
  const total = Math.round(seconds)
  const hour = Math.floor(total / 3600)
  const minute = Math.floor((total % 3600) / 60)
  const second = total % 60
  if (hour > 0) {
    return `${hour} 小时 ${minute} 分`
  }
  return minute > 0 ? `${minute} 分 ${second} 秒` : `${second} 秒`
}
