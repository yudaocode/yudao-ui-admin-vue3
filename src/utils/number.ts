import type { TableColumnCtx } from 'element-plus'

// ========== 展示：返回字符串，空值和非法值返回空串，0 正常显示 ==========

type DecimalInput = number | string | null | undefined

const DECIMAL_PATTERN = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i

const NUMBER_TEXT_PATTERN = /^-?\d{1,40}(\.\d{1,40})?$/ // 普通十进制文本，不含科学计数法

const DIVIDE_SCALE = 10 // 除法默认保留的小数位数

/** 匹配有限数字或未分组的十进制字符串（允许科学计数法）；空值、空白和非法值返回 null */
function matchDecimal(value: unknown): RegExpExecArray | null {
  const text =
    typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : ''
  const match = DECIMAL_PATTERN.exec(text)
  return match && (match[2] || match[3]) && Number.isFinite(Number(text)) ? match : null
}

/** 规范小数位数：0 ~ 20 的整数才生效，否则用默认值 */
function normalizeDigits(digits: unknown, defaultDigits: number): number {
  return typeof digits === 'number' && Number.isInteger(digits) && digits >= 0 && digits <= 20
    ? digits
    : defaultDigits
}

/** 十进制数字串加一 */
function incrementDigits(digits: string): string {
  const chars = digits.split('')
  for (let i = chars.length - 1; i >= 0; i--) {
    if (chars[i] !== '9') {
      chars[i] = String(Number(chars[i]) + 1)
      return chars.join('')
    }
    chars[i] = '0'
  }
  return `1${chars.join('')}`
}

/**
 * 按十进制字面量舍入并格式化
 *
 * 先舍入到 digits 位（半值远离零），再按需分组，消除负零
 *
 * @param value 数值或十进制字符串
 * @param digits 小数位数，调用方先规范
 * @param useGrouping 是否使用千分位分组
 * @param shift 小数点左移的位数，分转元传 2
 * @return 格式化后的字符串；空值或非法值返回空串
 */
function formatDecimalText(value: unknown, digits: number, useGrouping = false, shift = 0): string {
  const match = matchDecimal(value)
  if (!match) {
    return ''
  }
  const [, sign, integerText, fractionText = '', exponentText = '0'] = match
  // 去掉前导零，significant 的前 roundIndex 位是舍入后保留的部分
  const allDigits = integerText + fractionText
  const significant = allDigits.replace(/^0+/, '')
  const roundIndex =
    integerText.length -
    (allDigits.length - significant.length) +
    Number(exponentText) -
    shift +
    digits
  let units = '0'
  if (significant && roundIndex >= 0) {
    const padded = significant.padEnd(roundIndex + 1, '0')
    units = padded.slice(0, roundIndex) || '0'
    if (padded.charAt(roundIndex) >= '5') {
      units = incrementDigits(units)
    }
  }
  units = units.padStart(digits + 1, '0')
  let integerPart = units.slice(0, units.length - digits)
  if (useGrouping) {
    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  }
  const negative = sign === '-' && /[1-9]/.test(units)
  return (negative ? '-' : '') + integerPart + (digits ? `.${units.slice(-digits)}` : '')
}

/** 十进制字面量的小数位数，科学计数法按指数折算，最小为 0 */
function getDecimalScale(match: RegExpExecArray): number {
  return Math.max(0, (match[3] || '').length - Number(match[4] || 0))
}

/**
 * 十进制字面量乘以 10 的 scale 次幂，scale 不小于其小数位数时结果是整数
 *
 * scale 超过 20 时返回 NaN，避免展开过长的数字串，由调用方回退
 */
function scaleToInteger(match: RegExpExecArray, scale: number): number {
  return scale > 20 ? NaN : Number(formatDecimalText(match[0], 0, false, -scale))
}

/**
 * 格式化普通小数
 *
 * 例如说：formatDecimal(0.6) → '0.60'
 *
 * @param value 数值
 * @param digits 小数位数，默认 2；非法时回退默认值
 * @return 格式化后的字符串；空值或非法值返回空串
 */
export function formatDecimal(value: DecimalInput, digits = 2): string {
  return formatDecimalText(value, normalizeDigits(digits, 2))
}

/**
 * 格式化业务数量
 *
 * 例如说：formatCount(12.5) → '12.500'
 *
 * @param value 数量
 * @param digits 小数位数，默认 3；非法时回退默认值
 * @return 格式化后的字符串；空值或非法值返回空串
 */
export function formatCount(value: DecimalInput, digits = 3): string {
  return formatDecimalText(value, normalizeDigits(digits, 3))
}

/**
 * 格式化元金额
 *
 * 例如说：formatYuan(1234.5) → '1234.50'、formatYuan(1234.5, 2, true) → '1,234.50'
 *
 * @param value 金额，单位：元
 * @param digits 小数位数，默认 2；非法时回退默认值
 * @param useGrouping 是否使用千分位分组，默认不分组
 * @return 格式化后的字符串；空值或非法值返回空串
 */
export function formatYuan(value: DecimalInput, digits = 2, useGrouping = false): string {
  return formatDecimalText(value, normalizeDigits(digits, 2), useGrouping === true)
}

/**
 * 分转元，返回展示字符串
 *
 * 例如说：formatFenToYuan(123450) → '1234.50'
 *
 * @param fen 金额，单位：分
 * @param digits 小数位数，默认 2；非法时回退默认值
 * @return 格式化后的字符串；空值或非法值返回空串
 */
export function formatFenToYuan(fen: DecimalInput, digits = 2): string {
  return formatDecimalText(fen, normalizeDigits(digits, 2), false, 2)
}

/**
 * 格式化已有的百分数，不带 % 号
 *
 * 例如说：formatPercent(0.6) → '0.60'，表示 0.60%
 *
 * @param value 百分数，0.6 表示 0.6%
 * @param digits 小数位数，默认 2；非法时回退默认值
 * @return 格式化后的字符串；空值或非法值返回空串
 */
export function formatPercent(value: DecimalInput, digits = 2): string {
  return formatDecimalText(value, normalizeDigits(digits, 2))
}

/**
 * 按部分和总量计算占比，返回不带 % 号的百分数
 *
 * 先乘 100 再除以总量，按十进制舍入（半值远离零），例如说：formatRatioAsPercent(1, 4) → '25.00'、
 * (82, 320) → '25.63'、(0.17, 5.44) → '3.13'；已有比值 0.25 时传 (0.25, 1)
 *
 * @param part 部分
 * @param total 总量；为 0 时按占比 0 展示，如 '0.00'
 * @param digits 小数位数，默认 2；非法时回退默认值
 * @return 格式化后的字符串；空值或非法值返回空串
 */
export function formatRatioAsPercent(part: DecimalInput, total: DecimalInput, digits = 2): string {
  const partMatch = matchDecimal(part)
  const totalMatch = matchDecimal(total)
  if (!partMatch || !totalMatch) {
    return ''
  }
  const fractionDigits = normalizeDigits(digits, 2)
  const totalNumber = Number(totalMatch[0])
  if (totalNumber === 0) {
    return formatDecimalText(0, fractionDigits)
  }
  // 两数同乘 10 的幂化为整数，按整数商和余数舍入，避免浮点误差
  const scale = Math.max(getDecimalScale(partMatch), getDecimalScale(totalMatch))
  const partUnits = scaleToInteger(partMatch, scale)
  const totalUnits = scaleToInteger(totalMatch, scale)
  const dividend = Math.abs(partUnits) * 10 ** (fractionDigits + 2)
  const divisor = Math.abs(totalUnits)
  if (!Number.isSafeInteger(dividend + divisor)) {
    // 小数位过多或超出安全整数时，回退浮点计算
    const percent = (Number(partMatch[0]) * 100) / totalNumber
    return formatDecimalText(percent, fractionDigits)
  }
  let quotient = Math.floor(dividend / divisor)
  let remainder = dividend - quotient * divisor
  if (remainder < 0) {
    quotient--
    remainder += divisor
  }
  // 半值远离零
  if (remainder * 2 >= divisor) {
    quotient++
  }
  const sign = partUnits * totalUnits < 0 ? '-' : ''
  return formatDecimalText(`${sign}${quotient}`, fractionDigits, false, fractionDigits)
}

// ========== Element Plus 表格列的 formatter：第三个参数是单元格值 ==========

/**
 * 元金额列，保留两位小数
 *
 * @param row 行数据
 * @param column 字段
 * @param cellValue 金额，单位：元
 */
export function yuanFormatter(_row: any, _column: TableColumnCtx<any>, cellValue: any): string {
  return formatYuan(cellValue)
}

/**
 * 业务数量列，保留三位小数
 *
 * @param row 行数据
 * @param column 字段
 * @param cellValue 数量
 */
export function countFormatter(_row: any, _column: TableColumnCtx<any>, cellValue: any): string {
  return formatCount(cellValue)
}

/**
 * 分转元列，带 ￥ 前缀，空值或非法值返回空串
 *
 * @param row 行数据
 * @param column 字段
 * @param cellValue 金额，单位：分
 */
export function fenToYuanFormatter(
  _row: any,
  _column: TableColumnCtx<any>,
  cellValue: any
): string {
  const yuan = formatFenToYuan(cellValue)
  return yuan ? `￥${yuan}` : ''
}

// ========== 换算：返回数字，用于表单回填、计算和提交 ==========

/**
 * 分转元，返回数字（保留两位小数）
 *
 * @param fen 金额，单位：分；undefined 时返回 0
 */
export function fenToYuan(fen: number | string | undefined): number {
  if (typeof fen === 'undefined') {
    return 0
  }
  const parsedNumber = typeof fen === 'string' ? Number.parseFloat(fen) : fen
  return Number((parsedNumber / 100).toFixed(2))
}

/**
 * 元转分，按 Math.round 四舍五入取整
 *
 * undefined 返回 0；负数的 .5 向正无穷取整（-0.005 元 → 0 分）；
 * 浮点误差按原值参与计算（1.005 元 → 100 分）
 *
 * @param amount 金额，单位：元
 */
export function yuanToFen(amount: number | string | undefined): number {
  if (typeof amount === 'undefined') {
    return 0
  }
  const parsedNumber = typeof amount === 'string' ? Number.parseFloat(amount) : amount
  return Math.round(parsedNumber * 100)
}

/**
 * 基点转百分数，返回数字（保留两位小数）
 *
 * 例如说：8000 → 80、1234 → 12.34
 *
 * @param basisPoints 基点，1 基点 = 0.01%；undefined 时返回 0
 */
export function basisPointsToPercent(basisPoints: number | string | undefined): number {
  if (typeof basisPoints === 'undefined') {
    return 0
  }
  const parsedNumber =
    typeof basisPoints === 'string' ? Number.parseFloat(basisPoints) : basisPoints
  return Number((parsedNumber / 100).toFixed(2))
}

/**
 * 百分数转基点，按 Math.round 四舍五入取整
 *
 * 例如说：80 → 8000、12.34 → 1234
 *
 * @param percent 百分数，80 表示 80%；undefined 时返回 0
 */
export function percentToBasisPoints(percent: number | string | undefined): number {
  if (typeof percent === 'undefined') {
    return 0
  }
  const parsedNumber = typeof percent === 'string' ? Number.parseFloat(percent) : percent
  return Math.round(parsedNumber * 100)
}

/**
 * 普通折扣券百分数转折数，用于表单回填
 *
 * 例如说：80 → 8、85 → 8.5
 *
 * @param percent 百分数，80 表示应付 80%；合法范围 10 ~ 99 的整数
 */
export function percentToDiscount(percent: number): number {
  return percent / 10
}

/**
 * 普通折扣券折数转百分数，按 Math.round 取整，用于表单提交
 *
 * 例如说：8 → 80、8.5 → 85
 *
 * @param discount 折数，8 表示八折；合法范围 1 ~ 9.9，最多一位小数
 */
export function discountToPercent(discount: number): number {
  return Math.round(discount * 10)
}

// ========== 解析：严格识别数值，非法值返回 null 或空串，不做舍入 ==========

/** 是否为普通十进制文本，不含科学计数法 */
function isNumberText(value: unknown): value is string {
  return typeof value === 'string' && NUMBER_TEXT_PATTERN.test(value)
}

/**
 * 解析数值，仅接受有限数值与普通十进制文本，并消除负零
 *
 * 例如说：parseNumber('012.50') → 12.5、parseNumber('1e3') → null
 *
 * @param value 任意值
 * @return 数值；空值、非法值返回 null
 */
export function parseNumber(value: unknown): number | null {
  const valid = typeof value === 'number' ? Number.isFinite(value) : isNumberText(value)
  return valid ? Number(value) + 0 : null
}

/**
 * 转为规范的十进制文本：去掉前导零与尾零，展开科学计数法
 *
 * 文本不经过数值转换，保留全部有效位，例如说：toNumberText('0010000000000000.00010') → '10000000000000.0001'、
 * toNumberText(1e21) → '1000000000000000000000'
 *
 * @param value 任意值
 * @return 十进制文本；空值、非法值返回空串
 */
export function toNumberText(value: unknown): string {
  // 情况一：文本，直接去零
  if (isNumberText(value)) {
    const [integerText, fractionText = ''] = value.replace('-', '').split('.')
    const integer = integerText.replace(/^0+(?=\d)/, '')
    const fraction = fractionText.replace(/0+$/, '')
    const text = fraction ? `${integer}.${fraction}` : integer
    return value.startsWith('-') && text !== '0' ? `-${text}` : text
  }
  // 情况二：数值，展开科学计数法
  const number = parseNumber(value)
  if (number === null) {
    return ''
  }
  const [mantissa, exponent] = String(number).split('e')
  if (!exponent) {
    return mantissa
  }
  const [integer, fraction = ''] = mantissa.replace('-', '').split('.')
  const digits = integer + fraction
  const point = integer.length + Number(exponent)
  const text = point > 0 ? digits.padEnd(point, '0') : `0.${'0'.repeat(-point)}${digits}`
  return number < 0 ? `-${text}` : text
}

/**
 * 数字文本转为数值后大小是否会改变
 *
 * 例如说：isInexactNumber('10000000000000.0001') → true、isInexactNumber('12.50') → false
 *
 * @param value 任意值；不是文本时返回 false
 */
export function isInexactNumber(value: unknown): boolean {
  return typeof value === 'string' && toNumberText(value) !== toNumberText(parseNumber(value))
}

/**
 * 获取小数位数
 *
 * 例如说：getDecimalPlaces(1.25) → 2、getDecimalPlaces(1e-7) → 7
 *
 * @param value 数值
 */
export function getDecimalPlaces(value: number): number {
  const text = toNumberText(value)
  const index = text.indexOf('.')
  return index < 0 ? 0 : text.length - index - 1
}

// ========== 计算 ==========

/** 移动小数点，相当于乘以 10 的 digits 次幂；按文本移位，避免浮点误差 */
function shiftNumber(value: number, digits: number): number {
  const [mantissa, exponent = '0'] = String(value).split('e')
  return Number(`${mantissa}e${Number(exponent) + digits}`)
}

/**
 * 四舍五入（半值远离零），并消除负零
 *
 * 例如说：roundNumber(1.005, 2) → 1.01、roundNumber(-2.5, 0) → -3、roundNumber(1250, -2) → 1300
 *
 * @param value 数值；NaN、Infinity 原样返回
 * @param scale 小数位数；为负数时舍入到整数位，如 -2 为百位
 */
export function roundNumber(value: number, scale: number): number {
  if (!Number.isFinite(value)) {
    return value
  }
  if (getDecimalPlaces(value) <= scale) {
    return value + 0
  }
  const rounded = shiftNumber(Math.round(shiftNumber(Math.abs(value), scale)), -scale)
  return (value < 0 ? -rounded : rounded) + 0
}

/**
 * 加法，没有浮点尾差；减法传负数
 *
 * 例如说：addNumber(0.1, 0.2) → 0.3
 *
 * @param a 加数
 * @param b 加数
 */
export function addNumber(a: number, b: number): number {
  // 结果的小数位数不超过两数中较多的一方
  return roundNumber(a + b, Math.max(getDecimalPlaces(a), getDecimalPlaces(b)))
}

/**
 * 乘法，没有浮点尾差；金额乘法用 multiplyAmount
 *
 * 例如说：multiplyNumber(1.1, 1.1) → 1.21
 *
 * @param a 乘数
 * @param b 乘数
 */
export function multiplyNumber(a: number, b: number): number {
  // 结果的小数位数不超过两数之和
  return roundNumber(a * b, getDecimalPlaces(a) + getDecimalPlaces(b))
}

/**
 * 除法，四舍五入（半值远离零）
 *
 * 例如说：divideNumber(2, 3, 2) → 0.67
 *
 * @param a 被除数
 * @param b 除数
 * @param scale 小数位数，默认 10
 * @return 商；除数为 0 时返回 null
 */
export function divideNumber(a: number, b: number, scale = DIVIDE_SCALE): number | null {
  return b === 0 ? null : roundNumber(a / b, scale)
}

/**
 * 是否为 step 的整数倍
 *
 * 例如说：isMultipleOf(0.3, 0.1) → true
 *
 * @param value 数值；不是有限数时返回 false
 * @param step 步长；为 0 或不是有限数时返回 false
 */
export function isMultipleOf(value: number, step: number): boolean {
  return (
    Number.isFinite(value) &&
    Number.isFinite(step) &&
    step !== 0 &&
    multiplyNumber(Math.round(value / step), step) === value
  )
}

/**
 * 金额乘法，四舍五入保留两位小数
 *
 * @param price 金额
 * @param count 数量或比例
 * @return 乘积。如果有任一为空，则返回 undefined
 */
export function multiplyAmount(price: number, count: number) {
  if (price === null || price === undefined || count === null || count === undefined) {
    return undefined
  }
  return Number.parseFloat((price * count).toFixed(2))
}

/**
 * 百分数转比例，不做舍入，用于折扣、税率等计算
 *
 * 例如说：13 → 0.13、2.5 → 0.025
 *
 * @param percent 百分数，13 表示 13%；空值由调用方先给默认值
 */
export function percentToRatio(percent: number): number {
  return percent / 100
}

/**
 * 计算环比
 *
 * @param value 当前数值
 * @param reference 对比数值
 */
export function calculateRelativeRate(value?: number, reference?: number): number {
  // 防止除0
  if (!reference || reference === 0) {
    return 0
  }

  return Number.parseFloat(((100 * ((value || 0) - reference)) / reference).toFixed(0))
}

/**
 * 数组求和，跳过无法转为数字的项
 *
 * @param values 数字数组
 * @return 求和结果，默认为 0
 */
export function getSumValue(values: number[]): number {
  return values.reduce((prev, curr) => {
    const value = Number(curr)
    return Number.isNaN(value) ? prev : prev + value
  }, 0)
}
