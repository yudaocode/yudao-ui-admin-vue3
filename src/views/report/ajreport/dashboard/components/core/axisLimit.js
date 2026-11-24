/**
 * 坐标轴 min/max 取值：13 个坐标轴图表组件共用（原先各自复制一份）。
 *
 * ECharts 6 对 axis.min/max 的解析和 ECharts 5 不同，这里对齐 v5 的结果：
 * 1) 类目轴（category）的 min/max v5 实际不生效（字符串被当作类目名解析为无效值），v6 会把整张图画空 -> 类目轴一律不传；
 * 2) 数值轴：空串或无法转成数字的值视为未设置（保留 dataMin / dataMax 关键字），数字字符串原样保留。
 *
 * @param {*} v 配置面板里的最大值或最小值
 * @param {boolean} [isCategory] 该轴是否为类目轴（数值轴的调用一直只传第一个参数）
 * @returns 传给 ECharts 的 min / max；null 表示不设置
 */
export function axisLimit(v, isCategory) {
  if (isCategory || v === '' || v === null || v === undefined) return null
  if (v === 'dataMin' || v === 'dataMax') return v
  return Number.isFinite(Number(v)) ? v : null
}
// TODO @AI：不用对齐 v5 效果，按照 v6 合理的处理；其它类似的也是噢；差异的地方，总结好就行！！！