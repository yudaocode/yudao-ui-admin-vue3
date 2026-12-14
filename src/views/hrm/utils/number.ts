import { formatDecimal, formatPercent, formatYuan } from '@/utils'

/** 格式化 HRM 金额 */
export function formatHrmMoney(value?: number | null): string {
  return formatYuan(value || 0)
}

/** 格式化带千分位的 HRM 金额 */
export function formatHrmMoneyWithThousands(value?: number | null): string {
  return formatYuan(value || 0, 2, true)
}

/** 格式化 HRM 比例 */
export function formatHrmRate(value?: number | null): string {
  return value === undefined || value === null ? '-' : `${formatPercent(value)}%`
}

/** 格式化 HRM 绩效分数 */
export function formatHrmScore(value?: number | null): string {
  return value === undefined || value === null ? '-' : formatDecimal(value)
}

/** 格式化 HRM 天数 */
export function formatHrmDays(value?: number | null): string {
  return Number(value || 0)
    .toFixed(2)
    .replace(/\.00$/, '')
    .replace(/(\.\d)0$/, '$1')
}

/** 格式化 HRM 系数 */
export function formatHrmCoefficient(value?: number | null): string {
  return value === undefined || value === null ? '-' : formatDecimal(value)
}
