import type { EChartsOption } from 'echarts'

import type { SurveyStatisticsCrossRespVO } from '@/api/survey/statistics'

/** 展示的指标 */
export type CrossMetric = 'count' | 'rowRate' | 'colRate'

/** 柱图的排列方式：堆叠、分组 */
export type CrossChartType = 'stack' | 'group'

const MAX_CHART_WIDTH = 8000 // 单位像素，避免超出浏览器的画布上限

/** 获取图例名称；历史选项可能与现有选项同名，此时补上标识区分 */
function getSeriesName(
  table: SurveyStatisticsCrossRespVO,
  col: SurveyStatisticsCrossRespVO['cols'][number]
): string {
  const duplicated = table.cols.some((item) => item.key !== col.key && item.label === col.label)
  return duplicated ? `${col.label}（${col.key}）` : col.label
}

/** 构建交叉分析的柱图 */
export function buildCrossChartOption(
  table: SurveyStatisticsCrossRespVO,
  metric: CrossMetric,
  type: CrossChartType
): EChartsOption {
  const unit = metric === 'count' ? '' : '%'
  return {
    grid: { left: 16, right: 16, top: 48, bottom: 8, containLabel: true },
    legend: { type: 'scroll', top: 0, left: 0, right: 48 },
    tooltip: {
      trigger: 'item',
      confine: true,
      valueFormatter: (value) => `${value}${unit}`
    },
    xAxis: {
      type: 'category',
      data: table.rows.map((row) => row.label),
      axisLabel: { width: 96, overflow: 'truncate' }
    },
    yAxis: {
      type: 'value',
      minInterval: metric === 'count' ? 1 : undefined,
      axisLabel: { formatter: `{value}${unit}` }
    },
    series: table.cols.map((col, index) => ({
      type: 'bar' as const,
      name: getSeriesName(table, col),
      stack: type === 'stack' ? 'total' : undefined,
      barMaxWidth: 40,
      data: table.rows.map((row) => {
        const value = row.cells[index]?.[metric] ?? 0
        return metric === 'count' ? value : Number((value * 100).toFixed(2))
      })
    }))
  }
}

/** 获取柱图的最小宽度，单位像素；行列较多时横向滚动 */
export function getCrossChartWidth(
  table: SurveyStatisticsCrossRespVO,
  type: CrossChartType
): number {
  const rowWidth = type === 'group' ? table.cols.length * 10 + 24 : 56
  return Math.min(table.rows.length * rowWidth, MAX_CHART_WIDTH)
}
