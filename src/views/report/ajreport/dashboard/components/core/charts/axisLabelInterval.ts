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
  if (v === null || v === undefined || String(v).trim() === '') return 'auto'
  const interval = Number(v)
  return Number.isInteger(interval) && interval >= 0 ? interval : 'auto'
}

// TODO @AI：axis 多个方法，是不是可以整合下噢？
