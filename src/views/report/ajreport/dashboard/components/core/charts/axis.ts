/**
 * 坐标轴配置换算：坐标轴图表组件共用，按仓库固定的 ECharts 6.1.0 语义，把配置面板里的值换算成 ECharts 能正确处理的取值。
 * 1) min/max：axisLimit、applyAxisLimit；
 * 2) 类目轴标签间隔：axisLabelInterval；
 * 3) Y 轴标签固定宽度：axisLabelWidth、applyYAxisLabelWidth。
 */

// ========== 坐标轴 min/max ==========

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
  if (v === null || v === undefined || String(v).trim() === '') {
    return null
  }
  if (v === 'dataMin' || v === 'dataMax') {
    return v === (side === 'min' ? 'dataMin' : 'dataMax') ? v : null
  }
  if (!categories) {
    return Number.isFinite(Number(v)) ? v : null
  }
  // 类目轴：优先按真实类目名，取它的序号；找不到再把数字（含数字字符串）当序号，须是范围内的整数（0 合法）
  const index = categories.findIndex((item) => String(item) === String(v))
  if (index !== -1) {
    return index
  }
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

// ========== 类目轴标签间隔 ==========

/**
 * 类目轴标签间隔（各图表「X轴设置 / Y轴设置 - 数值间隔」）：按仓库固定的 ECharts 6.1.0 语义换算配置面板里的值。
 *
 * ECharts 6 的解析：axisLabel.interval 为 null、undefined 或 'auto' 时按标签宽度自动隔开，不重叠；
 * 其余值按数字处理，空串当 0 显示全部标签（数据点多时文字重叠），数字字符串参与加法变成字符串拼接，间隔不对。
 * 配置项的默认值是空串，输入框清空后又是 null，两者显示不同；这里统一为：留空自动间隔，填数字按该数字间隔（0 显示全部）。
 *
 * @param v 配置面板里的间隔（输入框保存的数字；默认、老数据可能是空串或数字字符串）
 * @returns 传给 ECharts 的 axisLabel.interval：非负整数，或 'auto'
 */
export function axisLabelInterval(v: string | number | null | undefined): number | 'auto' {
  if (v === null || v === undefined || String(v).trim() === '') {
    return 'auto'
  }
  const interval = Number(v)
  return Number.isInteger(interval) && interval >= 0 ? interval : 'auto'
}

// ========== Y 轴标签固定宽度 ==========

//
// Y 轴标签固定宽度（柱状图、折线图的「Y轴设置 - 标签宽度」）：多个图表并排时，绘图区左边（Y 轴在右侧时为右边）对齐，
// 不随标签文字长短变化。没配置时不改 grid，旧大屏显示不变。
//
// 宿主 Echart（not-merge=auto）对同一 options 对象的更新按 ECharts 合并：没写的属性沿用上一次的值，
// 所以切换时要显式写出新值（containLabel: false；清空时标签宽度、截断还原为 ECharts 默认），不能靠删除或省略。
//
// ECharts 6.1.0 的 containLabel 按标签文字估算宽度（axisLabel.width、对齐方式都不参与），所以配置了宽度时改用：
// 绘图区该侧按「边距 + 偏移 + 标签宽度 + 标签与轴的间距」定位，标签超宽截断；
// 其余方向用 outerBounds（边距）+ outerBoundsContain: 'axisLabel' 收进轴标签，效果同原来的 containLabel。

/** ECharts axisLabel.margin 的默认值：标签与轴线的间距 */
const AXIS_LABEL_MARGIN = 8

/**
 * 配置面板里的标签宽度（输入框保存的字符串；数字也接受）
 * @returns 正数为像素宽度；空、非数字、0 或负数为 null（自适应）
 */
export function axisLabelWidth(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || String(v).trim() === '') {
    return null
  }
  const width = Number(v)
  return Number.isFinite(width) && width > 0 ? width : null
}

/**
 * 按 Y 轴标签宽度调整 grid 和 yAxis；须在 grid（含 containLabel）和 yAxis 都设置好之后调用
 * @param grid 图表 option 的 grid：left/right/top/bottom 为像素边距
 * @param yAxis 图表 option 的 yAxis（单个）
 * @param width 配置面板里的标签宽度
 */
export function applyYAxisLabelWidth(
  grid: Record<string, any>,
  yAxis: Record<string, any>,
  width: unknown
) {
  const labelWidth = axisLabelWidth(width as string | number | null | undefined)
  if (labelWidth === null) {
    // 同一图表由固定宽度改为留空：显式还原（ECharts 默认不限宽、不截断）；grid 由调用方照旧写 containLabel: true，outerBounds 不生效
    yAxis.axisLabel = { ...yAxis.axisLabel, width: null, overflow: 'none' }
    return
  }
  const side = yAxis.position === 'right' ? 'right' : 'left'
  yAxis.axisLabel = { ...yAxis.axisLabel, width: labelWidth, overflow: 'truncate' }
  const bounds = {
    left: Number(grid.left) || 0,
    right: Number(grid.right) || 0,
    top: Number(grid.top) || 0,
    bottom: Number(grid.bottom) || 0
  }
  // 写 false 而不是删除：合并时删除的属性会沿用之前的 containLabel: true，而它优先于 outerBounds
  grid.containLabel = false
  grid.outerBoundsMode = 'auto'
  // Y 轴这一侧已按固定宽度留好位置；ECharts 截断文字是估算的，截断后可能比宽度多出几个像素，
  // 这一侧的 outerBounds 放宽一个标签宽度，避免因此挪动绘图区（其余三边照常兜底）
  grid.outerBounds = { ...bounds, [side]: bounds[side] - labelWidth }
  grid.outerBoundsContain = 'axisLabel'
  grid[side] = bounds[side] + (Number(yAxis.offset) || 0) + labelWidth + AXIS_LABEL_MARGIN
}
