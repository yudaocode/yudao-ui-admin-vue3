/**
 * 大屏组件的图表数据整形：把数据集接口返回的行数据，按 chartProperties（字段 → 用途）整理成各组件要的结构。
 * 都是不依赖组件实例的纯函数；导出入口 analysisChartsData（组件经 data/widgetData.ts 的 queryEchartsData 取数时调用），
 * 以及堆叠图按「缺值显示为空」取系列数据的 getStackSeriesData。
 * 按 chartType 分派的字符串是已存数据，不能改。
 */
import type {
  AjDashboardGetDataReqVO,
  AjDashboardDataRespVO
} from '@/api/report/ajreport/dashboard'

import { uniq } from 'lodash-es'

import { looseEqual } from '@/views/report/ajreport/utils'

/** 字段名 -> 用途（xAxis、yAxis、name、value 等，见 designer/utils/chart-properties.ts） */
type ChartProperties = Record<string, string>
/** 数据集返回的一行 */
type ChartRow = Record<string, any>

/**
 * 每行按字段用途改名的图表类型（见 roleRowsFn）：桑基图、矩形树图，以及统计图族（整形规则见 statChartData.ts）。
 * 取数结果原样交给组件按同名的静态数据规则整形
 */
const ROLE_ROW_CHART_TYPES = new Set([
  'widget-sankey',
  'widget-treemap',
  'widget-sunburst',
  'widget-tree',
  'widget-waterfall',
  'widget-graph',
  'widget-boxplot',
  'widget-candlestick',
  'widget-calendar-heatmap',
  'widget-theme-river',
  'widget-polar-bar'
])

/** 按 chartType 解析不同图表的数据；未列出的类型（如表格，数据不转）原样返回 */
export function analysisChartsData(
  params: Pick<AjDashboardGetDataReqVO, 'chartType' | 'chartProperties'>,
  data: AjDashboardDataRespVO
) {
  // widget-barchart 柱线图、widget-linechart 折线图、 widget-barlinechart 柱线图
  // widget-piechart 饼图、widget-funnel 漏斗图
  // widget-text 文本框
  // widge-table 表格(数据不要转)
  // widget-stackchart 堆叠图
  // widget-heatmap 热力图
  // widget-mapline 中国地图-路线图
  // widget-radar 雷达图
  // widget-select 下拉框
  // widget-stackMoreShowChart 堆叠多显图
  // widget-sankey 桑基图、widget-treemap 矩形树图、widget-sunburst 旭日图、widget-tree 树图及统计图族（每行按字段用途改名，聚合在组件里做，见 ROLE_ROW_CHART_TYPES）
  // widget-parallel 平行坐标（名称改名为 name，坐标轴字段保留原字段名，坐标轴顺序、轴名见行数组上的 axisFields）
  const chartType = params.chartType
  // 取数结果是行数组（后端不分页）；下面分派到的图表类型按配置转换，其余类型（如表格）原样返回
  const chartProperties = params.chartProperties as ChartProperties
  const rows: ChartRow[] = data
  if (
    chartType == 'widget-barchart' ||
    chartType == 'widget-linechart' ||
    chartType == 'widget-barlinechart' ||
    chartType == 'widget-scatter'
  ) {
    return barOrLineChartFn(chartProperties, rows)
  } else if (
    chartType == 'widget-piechart' ||
    chartType == 'widget-funnel' ||
    chartType == 'widget-scale'
  ) {
    return piechartFn(chartProperties, rows)
  } else if (chartType == 'widget-text') {
    return textChartFn(chartProperties, rows)
  } else if (chartType == 'widget-calendar') {
    return calendarChartFn(chartProperties, rows)
  } else if (chartType == 'widget-stackchart') {
    return stackChartFn(chartProperties, rows)
  } else if (chartType == 'widget-coord') {
    return coordChartFn(chartProperties, rows)
  } else if (chartType == 'widget-linemap') {
    return linemapChartFn(chartProperties, rows)
  } else if (chartType == 'widget-radar') {
    return radarChartFn(chartProperties, rows)
  } else if (chartType == 'widget-select') {
    return selectChartFn(chartProperties, rows)
  } else if (chartType == 'widget-mapv2chart') {
    return mapLLChartFn(chartProperties, rows)
  } else if (chartType == 'widget-stackMoreShowChart') {
    return stackMoreShowFn(chartProperties, rows)
  } else if (chartType == 'widget-videoMonitor') {
    return videoMonitorChartFn(chartProperties, rows)
  } else if (ROLE_ROW_CHART_TYPES.has(chartType as string)) {
    return roleRowsFn(chartProperties, rows)
  } else if (chartType == 'widget-parallel') {
    return parallelRowsFn(chartProperties, rows)
  } else {
    return data
  }
}

/** 柱状图、折线图、柱线图 */
function barOrLineChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  const xAxisList: unknown[] = []
  const series: ChartRow[] = []
  for (const key in chartProperties) {
    const obj: ChartRow = {}
    const seriesData: unknown[] = []
    const value = chartProperties[key]
    obj['type'] = value
    obj['name'] = key
    for (let i = 0; i < data.length; i++) {
      if (value.startsWith('xAxis')) {
        // 代表为x轴
        xAxisList[i] = data[i][key]
      } else {
        // 其他的均为series展示数据
        seriesData[i] = data[i][key]
      }
    }
    obj['data'] = seriesData
    if (!obj['type'].startsWith('xAxis')) {
      series.push(obj)
    }
  }
  analysisData['xAxis'] = xAxisList
  analysisData['series'] = series
  return analysisData
}

/** 堆叠图 */
function stackChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  const series: ChartRow[] = []
  //全部字段字典值
  const types = Object.values(chartProperties)
  //x轴字段、y轴字段名：x 轴按前缀识别，普通 xAxis 与时间轴 xAxis-minute/hour/day/month/year 都算（同下方 series 的排除条件）
  const xAxisField =
    Object.keys(chartProperties)[types.findIndex((type) => type.startsWith('xAxis'))]
  const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
  //x轴数值去重，y轴去重
  const xAxisList = uniq(data.map((item) => item[xAxisField]))
  const yAxisList = uniq(data.map((item) => item[yAxisField]))
  const dataGroup = groupRowsBy(data, yAxisField)
  for (const key in chartProperties) {
    if (chartProperties[key] !== 'yAxis' && !chartProperties[key].startsWith('xAxis')) {
      Object.keys(dataGroup).forEach((item) => {
        const data = new Array(xAxisList.length).fill(0)
        // 该分组在这些 x 轴值上没有数据行：照旧补 0，下标记在 missing 里，堆叠图可按配置显示为空（见 getStackSeriesData）
        const missing = new Set(xAxisList.keys())
        dataGroup[item].forEach((res) => {
          const index = xAxisList.indexOf(res[xAxisField])
          data[index] = res[key]
          missing.delete(index)
        })
        series.push({
          name: yAxisList[item],
          type: chartProperties[key],
          data: data,
          missing: [...missing]
        })
      })
    }
  }
  analysisData['xAxis'] = xAxisList
  analysisData['series'] = series
  return analysisData
}

/**
 * 堆叠图（widget-stackchart）一个系列的数据：缺值显示为空时，数据里没有的分组 × x 轴组合（stackChartFn 补的 0）改为空；
 * 有数据行的值原样，包括显式的 0。没打开时（老大屏）同原来补 0
 *
 * @param item analysisChartsData 返回的 series 中的一项
 * @param missingAsEmpty 组件配置的「缺值显示为空」
 */
export function getStackSeriesData(item: ChartRow, missingAsEmpty: boolean) {
  const missing: number[] = item.missing || []
  if (!missingAsEmpty || missing.length === 0) {
    return item.data
  }
  const data = item.data.slice()
  for (const index of missing) {
    data[index] = null
  }
  return data
}

/** 饼图、漏斗图 */
function piechartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'name') {
        obj['name'] = data[i][key]
      } else {
        obj['value'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 文本数据解析 */
function textChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'name') {
      } else {
        obj['value'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 日历数据解析 */
function calendarChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'date') {
        obj['date'] = data[i][key]
      } else {
        obj['data'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 视频监控数据解析 */
function videoMonitorChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'name') {
        obj['name'] = data[i][key]
      } else {
        obj['src'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/**
 * 桑基图（source、target、value）、矩形树图（path、value）：每行只保留映射了用途的字段，键改成用途名，
 * 与静态数据同形；合并重复边、按路径聚合等在组件里做（见 flowChartData.ts）
 */
function roleRowsFn(chartProperties: ChartProperties, data: ChartRow[]) {
  return data.map((row) => {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      obj[chartProperties[key]] = row[key]
    }
    return obj
  })
}

/**
 * 平行坐标：用途为 name 的字段改名为 name，用途为 axis 的字段各是一根坐标轴，行里保留原字段名，其余字段不带出。
 * 行数组上另带 axisFields（坐标轴的行内键、轴名，按字段用途里的顺序）：坐标轴的先后、轴名以它为准，
 * 不靠行的键——2024 这类整数样式的键会被排到最前；名为 name 的坐标轴字段在行里换一个不重名的键，轴名仍是 name。
 * 字段映射的显示名只改 axisFields 里的轴名（见 data/fieldMapping.ts 的 renameChartData）
 */
function parallelRowsFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const keys = Object.keys(chartProperties)
  const nameField = keys.find((key) => chartProperties[key] === 'name')
  const axisNames = keys.filter((key) => chartProperties[key] === 'axis')
  let nameAxisKey = 'name_'
  while (axisNames.includes(nameAxisKey)) nameAxisKey += '_'
  const axisFields = axisNames.map((name) => ({ key: name === 'name' ? nameAxisKey : name, name }))
  const rows: ChartRow[] & { axisFields?: typeof axisFields } = data.map((row) => {
    const obj: ChartRow = {}
    if (nameField !== undefined) {
      obj['name'] = row[nameField]
    }
    axisFields.forEach((axis) => {
      obj[axis.key] = row[axis.name]
    })
    return obj
  })
  rows.axisFields = axisFields
  return rows
}

/** 坐标系数据解析 */
function coordChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  const series: unknown[][] = []
  //全部字段字典值
  const types = Object.values(chartProperties)
  //x轴字段、y轴字段、数值字段名
  const xAxisField = Object.keys(chartProperties)[types.indexOf('xAxis')]
  const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
  const dataField = Object.keys(chartProperties)[types.indexOf('series')]
  //x轴数值去重，y轴去重
  const xAxisList = uniq(data.map((item) => item[xAxisField]))
  const yAxisList = uniq(data.map((item) => item[yAxisField]))
  analysisData['xAxis'] = xAxisList
  analysisData['yAxis'] = yAxisList
  for (const i in data) {
    series[i] = [data[i][xAxisField], data[i][yAxisField], data[i][dataField]]
  }
  analysisData['series'] = series
  return analysisData
}

/** 中国地图。路线图数据解析，适合source、target、value */
function linemapChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'source') {
        obj['source'] = data[i][key]
      } else if (value === 'target') {
        obj['target'] = data[i][key]
      } else if (
        value === 'sourceLongitude' ||
        value === 'sourceLatitude' ||
        value === 'targetLongitude' ||
        value === 'targetLatitude'
      ) {
        // 起点、终点的经纬度原样带出，与静态数据同名；是否有效由路线图判断（见 widgetLineMap 的 getCoord）
        obj[value] = data[i][key]
      } else {
        obj['value'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 雷达图 */
function radarChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  // 字段名
  const radarField: string[] = []
  let nameField
  for (const key in chartProperties) {
    if (chartProperties[key] == 'radar') {
      radarField.push(key)
    }
    if (chartProperties[key] == 'name') {
      nameField = key
    }
  }
  // 拿到数值
  analysisData['name'] = nameField
  analysisData['keys'] = radarField
  analysisData['value'] = data
  return analysisData
}

/** 下拉框 */
function selectChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  let valueField
  let labelField
  for (const key in chartProperties) {
    if (chartProperties[key] == 'value') {
      valueField = key
    }
    if (chartProperties[key] == 'label') {
      labelField = key
    }
  }
  if (valueField == null && labelField != null) {
    valueField = labelField
  }
  if (labelField == null && valueField != null) {
    labelField = valueField
  }
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    obj['value'] = data[i][valueField]
    obj['label'] = data[i][labelField]
    analysisData.push(obj)
  }
  return analysisData
}

/** 地图带经纬度数据解析 */
function mapLLChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = []
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {}
    for (const key in chartProperties) {
      const value = chartProperties[key]
      if (value === 'name') {
        obj['name'] = data[i][key]
      } else if (value === 'longitude') {
        obj['longitude'] = Number(data[i][key])
      } else if (value === 'latitude') {
        obj['latitude'] = Number(data[i][key])
      } else {
        obj['value'] = data[i][key]
      }
    }
    analysisData.push(obj)
  }
  return analysisData
}

/** 堆叠图多显示 */
function stackMoreShowFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {}
  //全部字段字典值
  const types = Object.values(chartProperties)
  //x轴字段、y轴字段名、数值
  const xAxisField = Object.keys(chartProperties)[types.indexOf('xAxis')]
  const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
  const bar = Object.keys(chartProperties)[types.indexOf('bar')]
  // 显示值1、显示值2
  const display1 = Object.keys(chartProperties)[types.indexOf('display1')]
  const display2 = Object.keys(chartProperties)[types.indexOf('display2')]
  const displayName = [display1, display2, bar]
  const legendName: unknown[] = []
  const axisList = Array.from(new Set(data.map((item) => item[xAxisField])))
  const names = Array.from(new Set(data.map((item) => item[yAxisField])))
  const dataValue: ChartRow[] = []
  for (let i = 0; i < names.length; i++) {
    const list: ChartRow[] = []
    const name = names[i]
    for (let j = 0; j < axisList.length; j++) {
      const date = axisList[j]
      // 按 == 匹配：同一列可能混有数字与数字字符串、null 与缺省值
      const find = data.find(
        (item) => looseEqual(item[xAxisField], date) && looseEqual(item[yAxisField], name)
      )
      if (find) {
        list.push({ data: find[bar], display1: find[display1], display2: find[display2] })
      } else {
        list.push({})
      }
    }
    legendName.push(name)
    dataValue.push({ prod: name, list: list })
  }
  analysisData['displayName'] = displayName
  analysisData['legendName'] = legendName
  analysisData['xAxis'] = axisList
  analysisData['series'] = dataValue
  return analysisData
}

/**
 * 按字段值分组，返回分组后的行数组列表。
 * 分组顺序、相等判断与 lodash uniq 相同（按首次出现的顺序、SameValueZero），保证与 stackChartFn 的 yAxisList 一一对应；
 * 不能用普通对象作分组表：10、2 这类整数键会按数值升序枚举，打乱首次出现的顺序，图例与数据列错配
 */
function groupRowsBy(array: ChartRow[], name: string) {
  const groups = new Map<unknown, ChartRow[]>()
  array.forEach(function (o) {
    const group = o[name]
    if (!groups.has(group)) {
      groups.set(group, [])
    }
    groups.get(group)!.push(o)
  })
  return Array.from(groups.values())
}
