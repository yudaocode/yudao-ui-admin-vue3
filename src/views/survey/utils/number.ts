import { formatDecimal, formatPercent, formatRatioAsPercent } from '@/utils'

/** 格式化占比，入参为 0 至 1 的比值；空值与非法值返回空串 */
export function formatRate(rate?: number | null, digits = 1): string {
  const text = formatRatioAsPercent(rate, 1, digits)
  return text ? `${text}%` : ''
}

/** 格式化得分率，入参为 0 至 100 的百分数；空值与非法值返回空串 */
export function formatScoreRate(rate?: number | null, digits = 1): string {
  const text = formatPercent(rate, digits)
  return text ? `${text}%` : ''
}

/** 格式化统计值：最多两位小数并去掉尾零；空值与非法值返回空串 */
export function formatStatNumber(value?: number | null): string {
  const text = formatDecimal(value)
  return text ? String(Number(text)) : ''
}
