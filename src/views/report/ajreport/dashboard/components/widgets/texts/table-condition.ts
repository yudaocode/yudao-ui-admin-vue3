/**
 * 表格组件 widgetTable 的列「条件样式」：按单元格的值匹配规则，改文字颜色、背景色。
 *
 * 规则存在列配置 dynamicAddTable[].conditions（编辑列弹窗 dynamic-add-table.vue 里配置），没有该字段的列不变。
 * 设计器、后台预览、匿名分享都由 widgetTable 渲染，同一个值显示相同；导出 XLSX、CSV 不带样式。
 */

/** 一条条件规则：值满足 operator、value 时，单元格使用 color（文字）、backgroundColor（背景） */
export interface TableConditionRule {
  operator?: string
  value?: string
  color?: string
  backgroundColor?: string
}

export const AJ_TABLE_CONDITION_OPERATOR_OPTIONS = [
  { label: '大于', value: '>' },
  { label: '大于等于', value: '>=' },
  { label: '小于', value: '<' },
  { label: '小于等于', value: '<=' },
  { label: '等于', value: '=' },
  { label: '不等于', value: '!=' },
  { label: '包含', value: 'includes' },
  { label: '为空', value: 'empty' }
] // 编辑列弹窗的「条件」选项；大于、小于等只比较数字，等于、不等于两边都是数字时按数值比较，否则按文本比较

/** 空值：null、undefined、空串或只有空白的字符串 */
const isEmptyValue = (value: unknown) =>
  value === null || value === undefined || (typeof value === 'string' && value.trim() === '')

/** 按数字取值：数字、数字字符串（如 '12.5'）可比较，其余（含空串、NaN、Infinity）不是数字 */
const toNumber = (value: unknown) => {
  if (typeof value !== 'number' && typeof value !== 'string') {
    return undefined
  }
  if (typeof value === 'string' && value.trim() === '') {
    return undefined
  }
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

/**
 * 支持的颜色：编辑列弹窗的取色器给出的 #十六进制（3、4、6、8 位）、rgb()/rgba()、hsl()/hsla()；
 * 其余写法（颜色名、带分号的文本等）不生效
 */
const COLOR_PATTERN =
  /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|hsl)a?\(\s*[\d.%\s,/+-]+\))$/i

/** 是否支持的颜色写法 */
export const isSupportedColor = (color: unknown): color is string =>
  typeof color === 'string' && COLOR_PATTERN.test(color.trim())

/**
 * 单元格的值是否满足规则。
 * 空值只匹配「为空」；除「为空」外，比较值没填的规则不生效；数字比较时任一边不是数字就不满足
 */
export const matchTableCondition = (rule: TableConditionRule, cellValue: unknown) => {
  if (rule.operator === 'empty') {
    return isEmptyValue(cellValue)
  }
  if (isEmptyValue(cellValue) || isEmptyValue(rule.value)) {
    return false
  }
  const cellNumber = toNumber(cellValue)
  const ruleNumber = toNumber(rule.value)
  const bothNumber = cellNumber !== undefined && ruleNumber !== undefined
  switch (rule.operator) {
    case '>':
      return bothNumber && cellNumber! > ruleNumber!
    case '>=':
      return bothNumber && cellNumber! >= ruleNumber!
    case '<':
      return bothNumber && cellNumber! < ruleNumber!
    case '<=':
      return bothNumber && cellNumber! <= ruleNumber!
    case '=':
      return bothNumber ? cellNumber === ruleNumber : String(cellValue) === String(rule.value)
    case '!=':
      return bothNumber ? cellNumber !== ruleNumber : String(cellValue) !== String(rule.value)
    case 'includes':
      return String(cellValue).includes(String(rule.value))
    default:
      return false
  }
}

/**
 * 单元格的条件样式：按规则顺序，取第一条满足且配了有效颜色的规则（排在前面的优先）；
 * 没有命中时返回 undefined，沿用表体、奇偶行样式
 */
export const getTableConditionStyle = (rules: unknown, cellValue: unknown) => {
  if (!Array.isArray(rules)) {
    return undefined
  }
  for (const rule of rules as TableConditionRule[]) {
    if (!rule || !matchTableCondition(rule, cellValue)) {
      continue
    }
    const style: Record<string, string> = {}
    if (isSupportedColor(rule.color)) {
      style.color = rule.color.trim()
    }
    if (isSupportedColor(rule.backgroundColor)) {
      style['background-color'] = rule.backgroundColor.trim()
    }
    if (Object.keys(style).length) {
      return style
    }
  }
  return undefined
}
