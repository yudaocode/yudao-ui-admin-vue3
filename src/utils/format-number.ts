/**
 * 分转元，保留指定位数的小数
 *
 * @param fen 金额，单位：分；undefined 时返回 '0.00'
 * @param digits 保留的小数位数，默认 2
 */
export function fenToYuanString(fen: number | string | undefined, digits = 2): string {
  if (typeof fen === 'undefined') return '0.00'
  const parsedNumber = typeof fen === 'string' ? Number.parseFloat(fen) : fen
  return (parsedNumber / 100).toFixed(digits)
}

/**
 * 分转元，固定两位小数，数据呈现的时候使用
 *
 * @param num 金额，单位：分
 */
export function fenToYuanFixed2(num: number | string | undefined): string {
  let str = '0.00'
  if (typeof num === 'undefined') return str
  const f = fenToYuanString(num)
  const decimalPart = f.split('.')[1]
  const len = decimalPart ? decimalPart.length : 0
  switch (len) {
    case 0: {
      str = `${f}.00`
      break
    }
    case 1: {
      str = `${f}0`
      break
    }
    case 2: {
      str = f
      break
    }
  }
  return str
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
  if (typeof amount === 'undefined') return 0
  const parsedNumber = typeof amount === 'string' ? Number.parseFloat(amount) : amount
  return Math.round(parsedNumber * 100)
}

/**
 * 分转元
 */
export function fenToYuan(price: number | string): string {
  return fenToYuanString(price)
}

/**
 * 分转元，返回数字
 */
export function fenToYuanNumber(price: number | string): number {
  return Number(fenToYuan(price))
}

// 格式化金额【分转元】
export const fenToYuanFormat = (_: any, __: any, cellValue: any, ___: any) => {
  return `￥${fenToYuanFixed2(cellValue)}`
}

/**
 * 计算环比
 *
 * @param value 当前数值
 * @param reference 对比数值
 */
export function calculateRelativeRate(value?: number, reference?: number): number {
  // 防止除0
  if (!reference || reference === 0) return 0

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

// ========== ERP 专属方法 ==========

const ERP_COUNT_DIGIT = 3
const ERP_PRICE_DIGIT = 2

/**
 * 【ERP】格式化 Input 数字
 *
 * 例如说：库存数量
 *
 * @param num 数量
 * @param digit 保留的小数位数
 * @return 格式化后的数量
 */
export function erpNumberFormatter(num: number | string | undefined, digit: number) {
  if (num === null || num === undefined) {
    return ''
  }
  if (typeof num === 'string') {
    num = Number.parseFloat(num)
  }
  // 如果非 number，则直接返回空串
  if (Number.isNaN(num)) {
    return ''
  }
  return num.toFixed(digit)
}

/**
 * 【ERP】格式化数量，保留三位小数
 *
 * 例如说：库存数量
 *
 * @param num 数量
 * @return 格式化后的数量
 */
export function erpCountInputFormatter(num: number | string | undefined) {
  return erpNumberFormatter(num, ERP_COUNT_DIGIT)
}

/**
 * 【ERP】格式化数量，保留三位小数
 *
 * Element Plus 表格列的 formatter，第三个参数是单元格值
 *
 * @param cellValue 数量
 * @return 格式化后的数量
 */
export function erpCountTableColumnFormatter(_: any, __: any, cellValue: any, ___: any) {
  return erpNumberFormatter(cellValue, ERP_COUNT_DIGIT)
}

/**
 * 【ERP】格式化金额，保留二位小数
 *
 * 例如说：库存数量
 *
 * @param num 数量
 * @return 格式化后的数量
 */
export function erpPriceInputFormatter(num: number | string | undefined) {
  return erpNumberFormatter(num, ERP_PRICE_DIGIT)
}

/**
 * 【ERP】格式化金额，保留二位小数
 *
 * Element Plus 表格列的 formatter，第三个参数是单元格值
 *
 * @param cellValue 数量
 * @return 格式化后的数量
 */
export function erpPriceTableColumnFormatter(_: any, __: any, cellValue: any, ___: any) {
  return erpNumberFormatter(cellValue, ERP_PRICE_DIGIT)
}

/**
 * 【ERP】价格计算，四舍五入保留两位小数
 *
 * @param price 价格
 * @param count 数量
 * @return 总价格。如果有任一为空，则返回 undefined
 */
export function erpPriceMultiply(price: number, count: number) {
  if (price === null || price === undefined || count === null || count === undefined) {
    return undefined
  }
  return Number.parseFloat((price * count).toFixed(ERP_PRICE_DIGIT))
}

/**
 * 【ERP】百分比计算，四舍五入保留两位小数
 *
 * 如果 total 为 0，则返回 0
 *
 * @param value 当前值
 * @param total 总值
 */
export function erpCalculatePercentage(value: number, total: number) {
  if (total === 0) return 0
  return ((value / total) * 100).toFixed(2)
}
