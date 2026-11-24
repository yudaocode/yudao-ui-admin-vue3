/**
 * 坐标轴 min/max 取值：13 个坐标轴图表组件共用，按仓库固定的 ECharts 6.1.0 语义换算配置面板里的值。
 *
 * ECharts 6 的解析（实测见 output/ajreport-p2/dashboard/e6/opus/probe-axis.log）：
 * 1) 类目轴：字符串只按类目名查找（找不到即整张图画空），数字按序号（四舍五入）；
 * 2) 数值轴：数字和数字字符串都可用，空串、非数字整张图画空；
 * 3) 'dataMin' 只能用于 min、'dataMax' 只能用于 max，放反了同样画空。
 * 这里只把有效的值交给 ECharts，其余回到自动范围（null），不会因为配置或动态数据变化而清空绘图。
 *
 * @param v 配置面板里的最小值或最大值（输入框保存的字符串；老数据可能是数字）
 * @param side 这是 min 还是 max
 * @param categories 类目轴当前的类目（轴的 data）；不传表示数值轴
 * @returns 传给 ECharts 的 min / max；null 表示自动
 */
export function axisLimit(
  v: string | number | null | undefined,
  side: 'min' | 'max',
  categories?: readonly unknown[]
): string | number | null {
  if (v === null || v === undefined || String(v).trim() === '') return null
  if (v === 'dataMin' || v === 'dataMax') {
    return v === (side === 'min' ? 'dataMin' : 'dataMax') ? v : null
  }
  if (!categories) return Number.isFinite(Number(v)) ? v : null
  // 类目轴：优先按真实类目名，取它的序号；找不到再把数字（含数字字符串）当序号，须是范围内的整数（0 合法）
  const index = categories.findIndex((item) => String(item) === String(v))
  if (index !== -1) return index
  const ordinal = Number(v)
  return Number.isInteger(ordinal) && ordinal >= 0 && ordinal < categories.length ? ordinal : null
}

/**
 * 按轴最终的类型和数据设置 min/max：组件在数据函数里写入类目、类型之后调用（静态数据、动态刷新、联动都会重算）
 * @param axis 图表 option 的 xAxis / yAxis（type 为 'category' 时用它的 data 作类目）
 * @param min 配置面板里的最小值
 * @param max 配置面板里的最大值
 */
export function applyAxisLimit(
  axis: { type?: string; data?: unknown[]; min?: unknown; max?: unknown },
  min: string | number | null | undefined,
  max: string | number | null | undefined
) {
  const categories = axis.type === 'category' ? axis.data || [] : undefined
  axis.min = axisLimit(min, 'min', categories)
  axis.max = axisLimit(max, 'max', categories)
}
// TODO @AI：不用对齐 v5 效果，按照 v6 合理的处理；其它类似的也是噢；差异的地方，总结好就行！！！DONE：E6 按 ECharts 6.1.0 语义处理——类目轴支持有效类目名和范围内序号（0 合法，数字字符串只在找不到同名类目时当序号），数值轴保留数字、数字字符串和对应一侧的 dataMin / dataMax；空值、不存在的类目、越界序号、非数字、放反的关键字回到自动范围，避免 v6 把整张图画空（动态数据换了类目同样按新类目重算）。类似的：6 个组件的 richInheritPlainLabel: false（纯为 v5 观感）已去掉，改用 v6 默认的 rich 继承外层 label 字体；图例缺纵向位置时回退「顶部」保留——它是配置项默认值，与设计器面板对缺字段的显示一致，不是 v5 特例
