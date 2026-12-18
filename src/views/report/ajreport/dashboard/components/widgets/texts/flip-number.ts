/**
 * 数字翻牌器（widgetFlipNumber.vue）的数值解析与格式化，都是不依赖组件实例的纯函数。
 * 取到的值按小数位数、千分位格式化成文本；空值、非数字统一显示占位符，不当 0 处理。
 * 数据集的 decimal、大 Long 可能以数字文本返回：一律按十进制文本处理（舍入、补零都在文本上做），不转 Number，避免丢精度；
 * 不依赖 Intl.NumberFormat 精确格式化字符串（Firefox 116+），构建目标的 Firefox 114/115 结果一致
 */

/** 空值占位：null、undefined、空串、非数字（含 NaN、Infinity）时显示，不翻成 0 */
export const FLIP_NUMBER_EMPTY = '--'

/** 小数位数上限：大屏数字用不到太多位 */
const MAX_DECIMALS = 10

/** 指数绝对值上限：覆盖 double 的范围（约 ±324），更大的按非数字处理，避免无界补零 */
const MAX_EXPONENT = 400

/** 十进制数字文本：符号、整数部分、小数部分、指数（如 Java BigDecimal 的 1E+3） */
const NUMBER_TEXT = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i

/**
 * 取到的值正规化成十进制文本的三段：是否负数、整数部分（无前导零）、小数部分（按原文，不补不删）。
 * 数值、bigint 先转字符串（数值为最短表示，可能带指数，如 1e-21）；数字文本去掉首尾空格。
 * null、undefined、空串、布尔、对象、非数字文本、NaN、Infinity、指数过大为 null（按空值显示）
 */
const toDecimal = (value: unknown) => {
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return null
  }
  const text =
    typeof value === 'number' || typeof value === 'bigint'
      ? String(value)
      : typeof value === 'string'
        ? value.trim()
        : ''
  const match = NUMBER_TEXT.exec(text)
  if (!match || !(match[2] || match[3])) {
    return null
  }
  const [, sign, integer, fraction = '', exponent = '0'] = match
  const shift = Number(exponent)
  if (Math.abs(shift) > MAX_EXPONENT) {
    return null
  }
  // 按指数移动小数点：点前不够时补前导零，点后不够时补尾随零
  const point = integer.length + shift
  const digits = '0'.repeat(Math.max(-point, 0)) + integer + fraction
  const at = Math.max(point, 0)
  return {
    negative: sign === '-',
    integer: digits.padEnd(at, '0').slice(0, at).replace(/^0+/, '') || '0',
    fraction: digits.slice(at)
  }
}

/** 配置的小数位数：清空（null、空串）或不是数字时为 null，表示按原值显示、不补零不四舍五入；其余取整后限制在 0~10 */
export const toFlipDecimals = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const num = Number(value)
  if (!Number.isFinite(num)) {
    return null
  }
  return Math.min(Math.max(Math.trunc(num), 0), MAX_DECIMALS)
}

/**
 * 格式化成翻牌显示的文本（不含前后缀），固定 en-US：逗号分组、点作小数点。
 * - 空值、非数字：FLIP_NUMBER_EMPTY
 * - 小数位数为 null：按原值显示；有值时截到该位数、补零，舍去的首位 ≥ 5 时进一（远离零，同 Intl 默认的 halfExpand）
 * - 负号只用于非零负数：舍入后为零（如 -0.001 保留 2 位）显示为 0.00
 */
export const formatFlipNumber = (
  value: unknown,
  options: { decimals: number | null; thousands: boolean }
): string => {
  const num = toDecimal(value)
  if (!num) {
    return FLIP_NUMBER_EMPTY
  }
  let { integer, fraction } = num
  const decimals = options.decimals
  if (decimals !== null) {
    // 整数、保留的小数拼成一个整数进位，再按位数拆回
    const kept = fraction.padEnd(decimals, '0').slice(0, decimals)
    const carry = fraction[decimals] >= '5' ? 1n : 0n
    const text = (BigInt(integer + kept) + carry).toString().padStart(decimals + 1, '0')
    integer = text.slice(0, text.length - decimals)
    fraction = text.slice(text.length - decimals)
  }
  const sign = num.negative && /[1-9]/.test(integer + fraction) ? '-' : ''
  const grouped = options.thousands
    ? new Intl.NumberFormat('en-US').format(BigInt(integer))
    : integer
  return sign + grouped + (fraction ? '.' + fraction : '')
}
