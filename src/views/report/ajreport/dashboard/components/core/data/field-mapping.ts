/**
 * 组件级字段映射（声明式）：同一个数据集被多个组件使用时，每个组件可以给字段起自己的显示名（如柱状图把 sales 显示为「销售额」，
 * 折线图显示为「销量」），保存在组件自己的 dynamicData.fieldMapping 里，不改数据集、不影响其他组件，也不执行任何脚本。
 * 选择哪些字段沿用原有的「字段用途」（chartProperties）：没选用途的字段本来就不参与图表。
 *
 * 只在前端取数结果上生效（见 data/widgetData.ts）：fieldMapping 不发给服务端，取数参数、合并在途请求都与没有映射时相同。
 * 只改显示：先按原字段名整形（原字段名是稳定的标识，系列、顶点、坐标轴的先后与没有映射时相同），
 * 再把整形结果里显示的名字换成显示名（见 renameChartData）。不在整形前改行的键：显示名为 2024 这类整数样式时，
 * 对象的键会被排到最前，系列、坐标轴的顺序随之改变；平行坐标的显示名还可能与内部的 name 键相撞
 */

/** 一条映射：原字段名 → 显示名 */
export interface AjFieldMappingItem {
  field: string
  alias: string
}

/**
 * 显示字段名的图表类型（chartType）：柱状、折线、柱线、散点的系列名，雷达图的顶点名，平行坐标的轴名都取字段名，改名后可见。
 * 其余类型的字段名不出现在图上（饼图、桑基图等按用途取值；表格有自己的表头设置），数据面板不显示映射
 */
export const FIELD_MAPPING_CHART_TYPES = new Set([
  'widget-barchart',
  'widget-linechart',
  'widget-barlinechart',
  'widget-scatter',
  'widget-radar',
  'widget-parallel'
])

/** 保存的映射 → 合法的条目：字段名、显示名都是去掉首尾空格后非空的文字，且显示名与原名不同；同一字段只取第一条 */
export const normalizeFieldMapping = (value: unknown): AjFieldMappingItem[] => {
  if (!Array.isArray(value)) {
    return []
  }
  const seen = new Set<string>()
  const result: AjFieldMappingItem[] = []
  for (const item of value) {
    const field = typeof item?.field === 'string' ? item.field : ''
    const alias = typeof item?.alias === 'string' ? item.alias.trim() : ''
    if (!field || !alias || alias === field || seen.has(field)) {
      continue
    }
    seen.add(field)
    result.push({ field, alias })
  }
  return result
}

/**
 * 实际生效的改名：原字段名 → 显示名。
 * 冲突时保留原名、不覆盖数据：显示名与另一个原字段同名（且那个字段没有被改名），或两条映射的显示名相同（其中一条不生效）
 *
 * @param rows 取数结果的行
 * @param chartProperties 字段 → 用途
 * @param mapping dynamicData.fieldMapping
 */
export function resolveFieldRename(
  rows: Record<string, any>[],
  chartProperties: Record<string, string> | undefined,
  mapping: unknown
): Map<string, string> {
  const items = normalizeFieldMapping(mapping)
  const rename = new Map<string, string>(items.map((item) => [item.field, item.alias]))
  if (!rename.size) {
    return rename
  }
  const fields = new Set<string>(Object.keys(chartProperties || {}))
  rows.forEach((row) => Object.keys(row || {}).forEach((key) => fields.add(key)))
  // 改名后不能有两个字段同名：有冲突时撤掉其中一条映射（后出现的字段优先撤），直到没有冲突；
  // 互换（a → b、b → a）不算冲突。每轮至少撤掉一条，必然结束
  let conflict = true
  while (conflict) {
    conflict = false
    const finals = new Map<string, string>() // 改名后的名字 → 原字段
    for (const field of fields) {
      const name = rename.get(field) ?? field
      const other = finals.get(name)
      if (other !== undefined) {
        const victim = rename.has(field) ? field : other
        console.warn(`字段映射：显示名「${name}」与其他字段重名，「${victim}」保留原名`)
        rename.delete(victim)
        conflict = true
        break
      }
      finals.set(name, field)
    }
  }
  return rename
}

/** 按改名表换掉对象的键，其余键不变；返回新的对象 */
const renameKeys = <T>(source: Record<string, T>, rename: Map<string, string>) => {
  const target: Record<string, T> = {}
  Object.keys(source).forEach((key) => {
    target[rename.get(key) ?? key] = source[key]
  })
  return target
}

/**
 * 按映射改名：行的键和字段用途的键一起改，其余字段不变；返回新的对象，不改传入的行。
 * 用于直接使用行数据的场合（如表格分页）；图表按 renameChartData 只改显示
 *
 * @param rows 取数结果的行
 * @param chartProperties 字段 → 用途
 * @param mapping dynamicData.fieldMapping
 */
export function applyFieldMapping(
  rows: Record<string, any>[],
  chartProperties: Record<string, string> | undefined,
  mapping: unknown
): { rows: Record<string, any>[]; chartProperties: Record<string, string> | undefined } {
  const rename = resolveFieldRename(rows, chartProperties, mapping)
  if (!rename.size) {
    return {
      rows,
      chartProperties
    }
  }
  return {
    rows: rows.map((row) => (row && typeof row === 'object' ? renameKeys(row, rename) : row)),
    chartProperties: chartProperties && renameKeys(chartProperties, rename)
  }
}

/**
 * 按原字段名整形后的图表数据 → 显示名（见 resolveFieldRename），只改显示的名字，顺序、数值不变；返回新的对象，不改传入的数据：
 * - 柱状、折线、柱线、散点：系列名；
 * - 雷达图：行、顶点（keys）、名称字段都保持原字段名（组件按配置的顶点 key 读取行里的值），只附上 fieldNames（原字段名 → 显示名），
 *   组件按顶点的 key 查到显示名，只改顶点名（indicator.name）；
 * - 平行坐标：坐标轴的显示名（axisFields，见 chartData.ts 的 parallelRowsFn），行的键仍是原字段名。
 * 其余类型原样返回
 */
export function renameChartData<T>(
  chartType: string | undefined,
  data: T,
  rename: Map<string, string>
): T {
  if (!rename.size || !data || typeof data !== 'object') {
    return data
  }
  const rn = (name: unknown) => (typeof name === 'string' ? (rename.get(name) ?? name) : name)
  const value = data as any
  if (chartType === 'widget-parallel' && Array.isArray(value.axisFields)) {
    const rows = value.slice()
    rows.axisFields = value.axisFields.map((axis) => ({ ...axis, name: rn(axis.name) }))
    return rows
  }
  if (Array.isArray(value)) {
    return data
  }
  if (
    chartType === 'widget-barchart' ||
    chartType === 'widget-linechart' ||
    chartType === 'widget-barlinechart' ||
    chartType === 'widget-scatter'
  ) {
    if (!Array.isArray(value.series)) {
      return data
    }
    return {
      ...value,
      series: value.series.map((item) => ({ ...item, name: rn(item?.name) }))
    }
  }
  if (chartType === 'widget-radar') {
    return {
      ...value,
      fieldNames: Object.fromEntries(rename)
    }
  }
  return data
}
