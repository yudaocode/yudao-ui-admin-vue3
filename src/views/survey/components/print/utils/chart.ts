import type { EChartsOption } from 'echarts'

import { formatRate, formatScoreRate, formatStatNumber } from './number'

/** 分布图类型：条形、柱形、饼图 */
export type DistributionChartType = 'bar' | 'column' | 'pie'

/** 分布项 */
export interface DistributionItem {
  name: string // 名称
  count: number // 数量
  rate: number // 占比，0 至 1
}

/** 数据系列，缺失的值不绘制 */
export interface ChartSeries {
  name: string // 名称
  values: (number | null)[] // 值
}

const COLORS = [
  '#409eff',
  '#67c23a',
  '#e6a23c',
  '#f56c6c',
  '#7b61ff',
  '#13c2c2',
  '#eb7f36',
  '#8c9eff',
  '#b8860b',
  '#909399'
]
const GRID = { left: 12, right: 24, top: 32, bottom: 12, containLabel: true }
const MAX_LABEL_WIDTH = 160 // 类目名过长时截断，完整名称见提示与表格

/** 横向条形图的高度，随类目数增长 */
export function getBarChartHeight(count: number, seriesCount = 1): number {
  return Math.max(200, count * Math.max(34, seriesCount * 18) + 70)
}

/** 分布图：条形、柱形或饼图 */
export function buildDistributionOption(
  items: DistributionItem[],
  type: DistributionChartType
): EChartsOption {
  if (type === 'pie') {
    return {
      color: COLORS,
      tooltip: { trigger: 'item', formatter: '{b}：{c}（{d}%）', confine: true },
      legend: { type: 'scroll', bottom: 0 },
      series: [
        {
          type: 'pie',
          radius: ['36%', '62%'],
          center: ['50%', '45%'],
          label: { formatter: '{b}\n{d}%', width: 120, overflow: 'truncate' },
          data: items
            .filter((item) => item.count > 0)
            .map((item) => ({ name: item.name, value: item.count }))
        }
      ]
    }
  }
  const horizontal = type === 'bar'
  const category = {
    type: 'category' as const,
    data: items.map((item) => item.name),
    inverse: horizontal,
    axisTick: { show: false },
    axisLabel: {
      width: horizontal ? MAX_LABEL_WIDTH : 90,
      overflow: 'truncate' as const,
      interval: horizontal || items.length <= 12 ? 0 : ('auto' as const)
    }
  }
  const value = { type: 'value' as const, minInterval: 1 }
  return {
    color: COLORS,
    grid: { ...GRID, right: horizontal ? 90 : 24, top: horizontal ? 12 : 32 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, confine: true },
    xAxis: horizontal ? value : category,
    yAxis: horizontal ? category : value,
    series: [
      {
        name: '数量',
        type: 'bar',
        barMaxWidth: horizontal ? 20 : 36,
        data: items.map((item) => item.count),
        label: {
          show: true,
          position: horizontal ? 'right' : 'top',
          formatter: (params: any) =>
            `${params.value}（${formatRate(items[params.dataIndex]?.rate)}）`
        }
      }
    ]
  }
}

/** 回收趋势图 */
export function buildTrendOption(names: string[], counts: number[]): EChartsOption {
  return {
    color: COLORS,
    grid: GRID,
    tooltip: { trigger: 'axis', confine: true },
    xAxis: { type: 'category', boundaryGap: false, data: names },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      {
        name: '回收数',
        type: 'line',
        smooth: true,
        smoothMonotone: 'x',
        showSymbol: names.length <= 31,
        areaStyle: { opacity: 0.12 },
        data: counts
      }
    ]
  }
}

/** 百分比堆叠条形图，用于矩阵各行的选项分布；值为 0 至 1 的比值 */
export function buildStackOption(names: string[], series: ChartSeries[]): EChartsOption {
  return {
    color: COLORS,
    grid: { ...GRID, top: 40 },
    legend: { type: 'scroll', top: 0 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      confine: true,
      valueFormatter: (value: any) => formatRate(value)
    },
    xAxis: {
      type: 'value',
      max: 1,
      axisLabel: { formatter: (value: number) => formatRate(value, 0) }
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: names,
      axisTick: { show: false },
      axisLabel: { width: MAX_LABEL_WIDTH, overflow: 'truncate' }
    },
    series: series.map((item) => ({
      name: item.name,
      type: 'bar' as const,
      stack: 'total',
      barMaxWidth: 22,
      data: item.values,
      label: {
        show: true,
        formatter: (params: any) => (params.value >= 0.08 ? formatRate(params.value, 0) : '')
      }
    }))
  }
}

/** 分组条形图，值的单位由 formatValue 决定 */
export function buildGroupBarOption(
  names: string[],
  series: ChartSeries[],
  formatValue: (value?: number | null) => string = formatStatNumber,
  max?: number
): EChartsOption {
  return {
    color: COLORS,
    grid: { ...GRID, top: series.length > 1 ? 40 : 12, right: 60 },
    legend: { show: series.length > 1, type: 'scroll', top: 0 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      confine: true,
      valueFormatter: (value: any) => formatValue(value)
    },
    xAxis: { type: 'value', max },
    yAxis: {
      type: 'category',
      inverse: true,
      data: names,
      axisTick: { show: false },
      axisLabel: { width: MAX_LABEL_WIDTH, overflow: 'truncate' }
    },
    series: series.map((item) => ({
      name: item.name,
      type: 'bar' as const,
      barMaxWidth: 20,
      data: item.values,
      label: {
        show: series.length <= 3,
        position: 'right' as const,
        formatter: (params: any) => formatValue(params.value)
      }
    }))
  }
}

/** 得分率对比图，值为 0 至 100；维度不足 3 个时雷达图无法成形，改用条形图 */
export function buildDimensionOption(names: string[], series: ChartSeries[]): EChartsOption {
  if (names.length < 3) {
    return buildGroupBarOption(names, series, formatScoreRate, 100)
  }
  return {
    color: COLORS,
    legend: { type: 'scroll', bottom: 0 },
    tooltip: {
      trigger: 'item',
      confine: true,
      valueFormatter: (value: any) => formatScoreRate(value)
    },
    radar: {
      center: ['50%', '46%'],
      radius: '62%',
      indicator: names.map((name) => ({ name, max: 100 })),
      axisName: { width: 110, overflow: 'truncate' }
    },
    series: [
      {
        type: 'radar',
        areaStyle: { opacity: 0.08 },
        data: series.map((item) => ({ name: item.name, value: item.values as number[] }))
      }
    ]
  }
}

/** 直方图 */
export function buildHistogramOption(
  buckets: { count: number; from: number; to: number }[]
): EChartsOption {
  return {
    color: COLORS,
    grid: GRID,
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, confine: true },
    xAxis: {
      type: 'category',
      data: buckets.map((item) => `${formatStatNumber(item.from)}~${formatStatNumber(item.to)}`),
      axisTick: { show: false },
      axisLabel: { interval: 0, rotate: buckets.length > 6 ? 30 : 0 } // 分段较多时旋转，避免标签重叠
    },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      {
        name: '人数',
        type: 'bar',
        barCategoryGap: '8%',
        data: buckets.map((item) => item.count),
        label: { show: true, position: 'top' }
      }
    ]
  }
}
