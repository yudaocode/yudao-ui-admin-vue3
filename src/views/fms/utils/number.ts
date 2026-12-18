import { formatYuan } from '@/utils'

const UPPERCASE_DIGITS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
const INTEGER_UNITS = ['', '拾', '佰', '仟']
const GROUP_UNITS = ['', '万', '亿', '兆']

/** 格式化四位整数分组的中文大写 */
function formatIntegerGroup(value: number) {
  let result = ''
  let zeroPending = false
  for (let position = 3; position >= 0; position--) {
    const unitValue = 10 ** position
    const digit = Math.floor(value / unitValue) % 10
    if (digit === 0) {
      if (result && value % unitValue > 0) {
        zeroPending = true
      }
      continue
    }
    if (zeroPending) {
      result += UPPERCASE_DIGITS[0]
    }
    result += `${UPPERCASE_DIGITS[digit]}${INTEGER_UNITS[position]}`
    zeroPending = false
  }
  return result
}

/** 格式化整数金额的中文大写 */
function formatIntegerAmount(value: number) {
  const groups: number[] = []
  let remainingValue = value
  while (remainingValue > 0) {
    groups.unshift(remainingValue % 10000)
    remainingValue = Math.floor(remainingValue / 10000)
  }

  let result = ''
  let zeroPending = false
  groups.forEach((group, index) => {
    if (group === 0) {
      if (result) {
        zeroPending = true
      }
      return
    }
    if (result && (zeroPending || group < 1000)) {
      result += UPPERCASE_DIGITS[0]
    }
    result += `${formatIntegerGroup(group)}${GROUP_UNITS[groups.length - index - 1]}`
    zeroPending = false
  })
  return result
}

/** 格式化金额的中文大写 */
export function formatUppercaseMoney(value: number) {
  if (!Number.isFinite(value)) {
    return ''
  }
  const amountInCents = Math.round(Math.abs(value) * 100)
  if (amountInCents === 0) {
    return '零元整'
  }

  const integerAmount = Math.floor(amountInCents / 100)
  const jiao = Math.floor((amountInCents % 100) / 10)
  const fen = amountInCents % 10
  let result = integerAmount ? `${formatIntegerAmount(integerAmount)}元` : ''
  if (jiao === 0 && fen === 0) {
    result += '整'
  } else {
    if (jiao > 0) {
      result += `${UPPERCASE_DIGITS[jiao]}角`
    } else if (integerAmount > 0 && fen > 0) {
      result += UPPERCASE_DIGITS[0]
    }
    if (fen > 0) {
      result += `${UPPERCASE_DIGITS[fen]}分`
    }
  }
  return value < 0 ? `负${result}` : result
}

/** 去掉小数末尾多余的 0，至少保留 minDigits 位 */
function trimFractionZeros(text: string, minDigits = 0) {
  const pointIndex = text.indexOf('.')
  if (pointIndex < 0) {
    return text
  }
  let end = text.length
  while (end > pointIndex + 1 + minDigits && text[end - 1] === '0') end--
  return text.slice(0, end === pointIndex + 1 ? pointIndex : end)
}

/** 是否未发生：空值、非法值或 0 */
function isEmptyOrZero(value?: number | string | null) {
  return !formatYuan(value) || Number(value) === 0
}

/** 格式化财务金额，两位小数、千分位；空值留白，0 显示 0.00 */
export function formatFmsAmount(value?: number | string | null) {
  return formatYuan(value, 2, true)
}

/** 格式化借贷发生额，未发生的一侧（空值或 0）留白 */
export function formatFmsEntryAmount(value?: number | string | null) {
  return isEmptyOrZero(value) ? '' : formatFmsAmount(value)
}

/** 格式化财务数量，千分位、最多四位小数并去掉末尾 0；未启用数量核算时留白 */
export function formatFmsQuantity(value?: number | string | null, enabled = true) {
  if (!enabled) {
    return ''
  }
  return trimFractionZeros(formatYuan(value, 4, true))
}

/** 格式化借贷发生数量，未发生的一侧（空值或 0）留白 */
export function formatFmsEntryQuantity(value?: number | string | null) {
  return isEmptyOrZero(value) ? '' : formatFmsQuantity(value)
}

/** 格式化财务单价，千分位、最少两位最多六位小数 */
export function formatFmsUnitPrice(value?: number | string | null) {
  return trimFractionZeros(formatYuan(value, 6, true), 2)
}

/** 格式化汇率 */
export function formatExchangeRate(value?: number) {
  return Number(value || 0).toLocaleString('zh-CN', {
    useGrouping: false,
    minimumFractionDigits: 2,
    maximumFractionDigits: 6
  })
}

/** 格式化科目余额 */
export function formatSubjectBalance(value?: number, direction?: string) {
  return `${direction ? `${direction} ` : ''}${Number(value || 0).toFixed(2)}`
}
