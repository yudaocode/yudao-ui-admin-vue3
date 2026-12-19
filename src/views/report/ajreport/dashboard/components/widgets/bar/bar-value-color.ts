/**
 * 柱状图「按值配色」（setup.valueColor）：写成「阈值:颜色」，多段用 | 分隔，如 80:#E01F28|60:#E4D225。
 * 柱子的值不小于某个阈值时用该颜色，同时满足多段时取阈值最大的一段；都不满足、值不是数值（见 toBarNumber）时仍用原配色。
 * 按值配色时柱子颜色是回调，图例图标取系列的 color：调用方要把配置的基准色写到系列 color 上，图例仍是原配色。
 * 阈值不是数字或颜色为空的段忽略；为空（旧大屏没有该项）时不生效
 */

interface ValueColorRule {
  threshold: number
  color: string
}

/**
 * 解析按值配色，按阈值从大到小排序
 *
 * @param text 配置的按值配色
 */
export function parseValueColors(text: unknown): ValueColorRule[] {
  if (typeof text !== 'string' || !text.trim()) {
    return []
  }
  const rules: ValueColorRule[] = []
  for (const part of text.split('|')) {
    const index = part.indexOf(':')
    if (index <= 0) {
      continue
    }
    const thresholdText = part.slice(0, index).trim()
    const color = part.slice(index + 1).trim()
    const threshold = Number(thresholdText)
    if (!thresholdText || !Number.isFinite(threshold) || !color) {
      continue
    }
    rules.push({ threshold, color })
  }
  return rules.sort((a, b) => b.threshold - a.threshold)
}

/** 按值配色是否生效：至少有一段有效 */
export const hasValueColors = (text: unknown) => parseValueColors(text).length > 0

/** 柱子的值转数字：只认数字和非空白的数字字符串；空白、布尔、null 等不是数值，不按阈值配色 */
const toBarNumber = (value: unknown) => {
  if (typeof value === 'number') {
    return value
  }
  if (typeof value === 'string' && value.trim()) {
    return Number(value)
  }
  return NaN
}

/**
 * 在原柱子颜色上叠加按值配色：没有有效的段时原样返回
 *
 * @param color 原柱子颜色：固定颜色，或按 ECharts 回调参数取色的函数
 * @param text 配置的按值配色
 */
export function withValueColor(color: any, text: unknown) {
  const rules = parseValueColors(text)
  if (!rules.length) {
    return color
  }
  return (params) => {
    const value = toBarNumber(params.value)
    const rule = Number.isFinite(value) ? rules.find((item) => value >= item.threshold) : undefined
    if (rule) {
      return rule.color
    }
    return typeof color === 'function' ? color(params) : color
  }
}
