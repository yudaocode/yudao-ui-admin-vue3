import type { EChartsOption, LegendComponentOption } from 'echarts'

import type { SurveyStatWordItem } from '@/api/survey/statistics'

import { isNumber, stripAreaSuffix } from '@/utils'

import { formatRate, formatScoreRate, formatStatNumber } from './number'

/** 分布图类型：条形、柱形、仪表盘、饼图；仪表盘仅用于 NPS */
export type DistributionChartType = 'bar' | 'column' | 'gauge' | 'pie'

/** 分布项 */
export interface DistributionItem {
  name: string // 名称
  count: number // 数量
  rate: number // 占比，0 至 1
}

/** 数据系列，缺失的值不绘制 */
interface ChartSeries {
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
const CHINA_PROVINCES = [
  '北京',
  '天津',
  '河北',
  '山西',
  '内蒙古',
  '辽宁',
  '吉林',
  '黑龙江',
  '上海',
  '江苏',
  '浙江',
  '安徽',
  '福建',
  '江西',
  '山东',
  '河南',
  '湖北',
  '湖南',
  '广东',
  '广西',
  '海南',
  '重庆',
  '四川',
  '贵州',
  '云南',
  '西藏',
  '陕西',
  '甘肃',
  '青海',
  '宁夏',
  '新疆',
  '台湾',
  '香港',
  '澳门'
] // 省级行政区，名称同 china.json 地图
const GRID = { left: 12, right: 24, top: 32, bottom: 12, containLabel: true }
const MAX_LABEL_WIDTH = 160 // 类目名过长时截断，完整名称见提示与表格
const LEGEND_FONT_SIZE = 12
const LEGEND_ITEM_EXTRA = 38 // 单个图例除文字外的宽度：图形、图形与文字的间距、图例间距
const LEGEND_ROW_HEIGHT = 24 // 图例换行时的行高

const NPS_LEVELS = [
  { min: 50, name: '优秀', color: '#67c23a' },
  { min: 0, name: '良好', color: '#e6a23c' },
  { min: -100, name: '待提升', color: '#f56c6c' }
] // NPS 评级，按下限从高到低排列

/** 横向条形图的高度，随类目数增长 */
export function getBarChartHeight(count: number, seriesCount = 1): number {
  return Math.max(200, count * Math.max(34, seriesCount * 18) + 70)
}

/** 估算图例行数；全角字符按一个字号的宽度计算，其它字符按六成 */
function getLegendRows(names: string[], width: number): number {
  let rows = 1
  let used = 0
  for (const name of names) {
    const textWidth = Array.from(name).reduce(
      (sum, char) => sum + LEGEND_FONT_SIZE * (char.charCodeAt(0) > 255 ? 1 : 0.6),
      0
    )
    const itemWidth = Math.min(textWidth, MAX_LABEL_WIDTH) + LEGEND_ITEM_EXTRA
    if (used > 0 && used + itemWidth > width) {
      rows++
      used = 0
    }
    used += itemWidth
  }
  return rows
}

/** 获取图例的名称；饼图取扇区，其它图取系列 */
function getLegendNames(option: EChartsOption): string[] {
  return [option.series ?? []]
    .flat()
    .flatMap((item) =>
      item.type === 'pie'
        ? ((item.data ?? []) as { name: string }[]).map((data) => data.name)
        : [String(item.name ?? '')]
    )
}

/**
 * 转为静态图的配置：图例不能翻页，全部展开，并为多出的行留出高度
 *
 * @param option 图表配置
 * @param width 图片宽度，单位像素
 * @returns 静态图的配置，以及需要增加的高度
 */
export function buildStaticOption(
  option: EChartsOption,
  width: number
): { extraHeight: number; option: EChartsOption } {
  const legend = option.legend as LegendComponentOption | undefined
  if (!legend || legend.show === false) {
    return {
      extraHeight: 0,
      option: {
        ...option,
        animation: false
      }
    }
  }
  const rows = getLegendRows(getLegendNames(option), width - 24)
  const extraHeight = (rows - 1) * LEGEND_ROW_HEIGHT
  const grid = option.grid as typeof GRID | undefined
  return {
    extraHeight,
    option: {
      ...option,
      animation: false,
      legend: {
        ...legend,
        type: 'plain',
        textStyle: { width: MAX_LABEL_WIDTH, overflow: 'truncate' }
      },
      // 图例在上方的图，绘图区随图例下移
      ...(grid ? { grid: { ...grid, top: grid.top + extraHeight } } : {})
    }
  }
}

/** 分布图：条形、柱形或饼图 */
export function buildDistributionOption(
  items: DistributionItem[],
  type: Exclude<DistributionChartType, 'gauge'>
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

/**
 * NPS 仪表盘，按评级分为红、橙、绿三段
 *
 * @param score 净推荐值，-100 至 100；没有样本时为空，不显示指针
 * @returns 图表配置
 */
export function buildNpsGaugeOption(score?: number | null): EChartsOption {
  const value = isNumber(score) ? score : null
  const level = value === null ? undefined : NPS_LEVELS.find((item) => value >= item.min)
  const color = level?.color ?? '#909399'
  const text = value === null ? '-' : `${value > 0 ? '+' : ''}${formatStatNumber(value)}`
  const levelName = level?.name ?? '暂无数据'
  return {
    tooltip: { formatter: () => `NPS：${text}（${levelName}）`, confine: true },
    series: [
      {
        name: 'NPS',
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        min: -100,
        max: 100,
        splitNumber: 4,
        center: ['50%', '68%'],
        radius: '112%',
        axisLine: {
          lineStyle: {
            width: 18,
            color: [
              [0.5, '#f56c6c'],
              [0.75, '#e6a23c'],
              [1, '#67c23a']
            ]
          }
        },
        axisTick: { show: false },
        splitLine: { distance: -18, length: 18, lineStyle: { color: '#fff', width: 2 } },
        axisLabel: { distance: 26, color: '#909399', fontSize: 12 },
        pointer: { show: value !== null, length: '58%', width: 5, itemStyle: { color } },
        anchor: { show: value !== null, size: 12, itemStyle: { color } },
        title: { show: false },
        detail: {
          offsetCenter: [0, '34%'],
          formatter: () => `{value|${text}}\n{level|${levelName}}`,
          rich: {
            value: { color, fontSize: 28, fontWeight: 'bold', lineHeight: 34 },
            level: { color, fontSize: 14, lineHeight: 20 }
          }
        },
        data: [{ name: 'NPS', value: value ?? 0 }]
      }
    ]
  }
}

/**
 * 中国地图，按省份的数量着色；内网、海外等不属于省份的项不展示
 *
 * @param items 地域分布，名称为省份全称或简称
 * @returns 图表配置，使用前需要以 china 为名注册地图
 */
export function buildChinaMapOption(items: DistributionItem[]): EChartsOption {
  const provinces = new Map<string, DistributionItem>(
    CHINA_PROVINCES.map((name) => [name, { name, count: 0, rate: 0 }])
  )
  for (const item of items) {
    const province = provinces.get(stripAreaSuffix(item.name).replace(/(?:特别行政区|市)$/, ''))
    if (province) {
      province.count += item.count
      province.rate += item.rate
    }
  }
  const list = [...provinces.values()]
  return {
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: (params: any) => {
        const province = provinces.get(params.name)
        if (!province) {
          return ''
        }
        const rate = province.count > 0 ? `（${formatRate(province.rate)}）` : ''
        return `${province.name}：${province.count} 份${rate}`
      }
    },
    visualMap: {
      type: 'continuous',
      min: 0,
      max: Math.max(1, ...list.map((item) => item.count)),
      left: 0,
      bottom: 0,
      itemHeight: 80,
      text: ['高', '低'],
      inRange: { color: ['#dbeafe', '#409eff', '#1d4ed8'] }
    },
    series: [
      {
        name: '答卷数',
        type: 'map',
        map: 'china',
        roam: false,
        selectedMode: false,
        // color 用于不参与着色的省份，缺省时会取默认色板
        itemStyle: { areaColor: '#f3f5f8', color: '#f3f5f8', borderColor: '#c0c4cc' },
        emphasis: { label: { color: '#303133' }, itemStyle: { areaColor: '#fde68a' } },
        // 没有答卷的省份不参与着色，保留浅灰底色
        data: list.map((item) => ({
          name: item.name,
          value: item.count,
          visualMap: item.count > 0
        }))
      }
    ]
  }
}

/** 词云图，字号随次数增大；颜色按顺序取，避免重绘时变色 */
export function buildWordCloudOption(words: SurveyStatWordItem[]): EChartsOption {
  return {
    tooltip: { trigger: 'item', formatter: '{b}：{c} 次', confine: true },
    series: [
      {
        type: 'wordCloud',
        shape: 'circle',
        width: '94%',
        height: '94%',
        sizeRange: [14, 42],
        rotationRange: [-15, 15],
        rotationStep: 15,
        gridSize: 8,
        textStyle: { fontWeight: 'bold' },
        emphasis: { focus: 'self' },
        data: words.map((item, index) => ({
          name: item.word,
          value: item.count,
          textStyle: { color: COLORS[index % COLORS.length] }
        }))
      }
    ]
  } as EChartsOption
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

/** 分组条形图，值的单位由 formatValue 决定；指定 max 时为百分比，坐标轴也带单位 */
export function buildGroupBarOption(
  names: string[],
  series: ChartSeries[],
  formatValue: (value?: number | null, digits?: number) => string = formatStatNumber,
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
    xAxis:
      max === undefined
        ? { type: 'value' }
        : {
            type: 'value',
            max,
            axisLabel: { formatter: (value: number) => formatValue(value, 0) }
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

/** 得分率裁剪到 0 至 100，避免超出绘图范围 */
function clampScoreRate(rate: number | null): number | null {
  return isNumber(rate) ? Math.min(100, Math.max(0, rate)) : null
}

/** 得分率对比图，值为 0 至 100，不绘制没有得分率的维度；不足 3 个时雷达图无法成形，改用条形图 */
export function buildDimensionOption(names: string[], series: ChartSeries[]): EChartsOption {
  const indexes = names
    .map((_, index) => index)
    .filter((index) => series.some((item) => isNumber(item.values[index])))
  const validNames = indexes.map((index) => names[index])
  const validSeries = series.map((item) => ({
    name: item.name,
    values: indexes.map((index) => clampScoreRate(item.values[index]))
  }))
  if (validNames.length < 3) {
    return buildGroupBarOption(validNames, validSeries, formatScoreRate, 100)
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
      indicator: validNames.map((name) => ({ name, min: 0, max: 100 })),
      axisName: { width: 110, overflow: 'truncate' }
    },
    series: [
      {
        type: 'radar',
        areaStyle: { opacity: 0.08 },
        data: validSeries.map((item) => ({
          name: item.name,
          value: item.values.map((value) => value ?? '-')
        }))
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
