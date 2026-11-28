/**
 * Y 轴标签固定宽度（柱状图、折线图的「Y轴设置 - 标签宽度」）：多个图表并排时，绘图区左边（Y 轴在右侧时为右边）对齐，
 * 不随标签文字长短变化。没配置时不改 grid，旧大屏显示不变。
 *
 * 宿主 Echart（not-merge=auto）对同一 options 对象的更新按 ECharts 合并：没写的属性沿用上一次的值，
 * 所以切换时要显式写出新值（containLabel: false；清空时标签宽度、截断还原为 ECharts 默认），不能靠删除或省略。
 *
 * ECharts 6.1.0 的 containLabel 按标签文字估算宽度（axisLabel.width、对齐方式都不参与），所以配置了宽度时改用：
 * 绘图区该侧按「边距 + 偏移 + 标签宽度 + 标签与轴的间距」定位，标签超宽截断；
 * 其余方向用 outerBounds（边距）+ outerBoundsContain: 'axisLabel' 收进轴标签，效果同原来的 containLabel。
 */

/** ECharts axisLabel.margin 的默认值：标签与轴线的间距 */
const AXIS_LABEL_MARGIN = 8

/**
 * 配置面板里的标签宽度（输入框保存的字符串；数字也接受）
 * @returns 正数为像素宽度；空、非数字、0 或负数为 null（自适应）
 */
export function axisLabelWidth(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || String(v).trim() === '') return null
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

// TODO @AI：axis 多个方法，是不是可以整合下噢？
