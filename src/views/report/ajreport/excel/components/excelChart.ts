/**
 * Excel 报表内嵌图表的图表设置与 ECharts 配置生成（上游跟进 AF.24）。纯函数，不依赖表格引擎，也不碰 DOM。
 *
 * 图表设置沿用原图表插件 chartmix 的结构（chartOptions）：库里的存量图表、后端的展开（数据区域随扩展改写）、预览取数、
 * 导出 xlsx 的原生图表都按它处理（见后端 AjExcelChartUtil），所以不另起一套格式。本文件把 chartmix 里与界面无关的三段逻辑
 * 照原算法移植过来，存量图表换引擎后画出来的系列、分类、图例与原来一致：
 * 1. 标题行列的识别与区域划分（detectTitle、splitRange）
 * 2. 由单元格数据生成系列、分类、图例（buildCache、applySeries），含转置与系列顺序
 * 3. 图表设置转成 ECharts 配置（toEChartsOption）
 *
 * 原插件用 ECharts 4 画图，宿主是 ECharts 6：调色板、网格边距、坐标轴文字颜色等缺省值不同， TODO @AI：不要考虑 ECharts 4 把？都改成 ECharts 6 的噢。
 * toEChartsOption 里把这些缺省值显式写成 ECharts 4 的，外观不随版本变化。
 */

/** 图表类型与样式：chartAllType 为「echarts|类型|样式」，共 12 种，同原插件；后端导出 xlsx 认其中的全部类型 */
export const AJ_EXCEL_CHART_TYPES = [
  {
    type: 'line',
    name: '折线图',
    styles: [
      { style: 'default', name: '折线图' },
      { style: 'smooth', name: '平滑折线图' },
      { style: 'label', name: '带数据标签的折线图' }
    ]
  },
  {
    type: 'area',
    name: '面积图',
    styles: [
      { style: 'default', name: '面积图' },
      { style: 'stack', name: '堆叠面积图' }
    ]
  },
  {
    type: 'column',
    name: '柱状图',
    styles: [
      { style: 'default', name: '柱状图' },
      { style: 'stack', name: '堆叠柱状图' }
    ]
  },
  {
    type: 'bar',
    name: '条形图',
    styles: [
      { style: 'default', name: '条形图' },
      { style: 'stack', name: '堆叠条形图' }
    ]
  },
  {
    type: 'pie',
    name: '饼图',
    styles: [
      { style: 'default', name: '饼图' },
      { style: 'split', name: '分离型饼图' },
      { style: 'ring', name: '环形图' }
    ]
  }
] as const

/** ECharts 4 的默认调色板：原插件没有给系列指定颜色，按它取色 */
const ECHARTS4_COLORS = [
  '#c23531',
  '#2f4554',
  '#61a0a8',
  '#d48265',
  '#91c7ae',
  '#749f83',
  '#ca8622',
  '#bda29a',
  '#6e7074',
  '#546570',
  '#c4ccd3'
]

/** 标题行（列）的设置：exits（原插件的拼写）为是否有标题，range 为标题占的行（列）范围 */
export interface ChartTitleCheck {
  exits: boolean
  range: [number, number]
}

/** 区域划分：标题、行标题、列标题、内容各自在 chartData 里的行列范围 */
export interface ChartSplit {
  title: { row: number[]; column: number[] } | null
  rowtitle: { row: number[]; column: number[] } | null
  coltitle: { row: number[]; column: number[] } | null
  content: { row: number[]; column: number[] }
  type: 'normal' | 'leftright' | 'topbottom' | 'contentonly'
  range: any
}

/** 由单元格数据得出的系列缓存：series[分类下标][系列下标]，label 为系列名，xAxis 为分类名 */
export interface ChartCache {
  title?: { text: any }
  xAxis?: any[]
  label?: any[]
  series?: any[][]
  series_tpye?: Record<number, string>
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

/** 是否数字（空串、null 不算） */
const isNumeric = (value: any) => value !== '' && value != null && !isNaN(value)

/** 单元格没有内容：null、数字、值是数字、没有值、空串都算「不是标题文字」，同原插件的判断 */
const isTitleText = (cell: any) =>
  !(
    cell === null ||
    isNumeric(cell) ||
    (typeof cell === 'object' && isNumeric(cell.v)) ||
    (typeof cell === 'object' && cell.v === undefined) ||
    cell === '' ||
    cell.v === ''
  )

const isDateCell = (cell: any) => !!(cell && cell.ct && cell.ct.fa === 'yyyy-MM-dd')

/**
 * 识别标题行、标题列：从右下角沿对角线向左上找到第一个文字单元格，它上方、左方的范围就是标题。
 * 整块都是标题（没有内容）时按没有标题处理
 *
 * @return [标题行, 标题列]
 */
export const detectTitle = (chartData: any[][]): [ChartTitleCheck, ChartTitleCheck] => {
  let r = chartData.length - 1
  let c = (chartData[0]?.length ?? 0) - 1
  let row: number | undefined
  let column: number | undefined
  while (r >= 0 && c >= 0) {
    const cell = chartData[r][c]
    if (isTitleText(cell)) {
      if (r === chartData.length - 1 && c === chartData[0].length - 1) {
        row = r
        column = c
      } else {
        row = r + 1
        column = c + 1
      }
      break
    }
    if (isDateCell(cell)) {
      row = r + 1
      column = c + 1
      break
    }
    row = r--
    column = c--
  }
  let rowCheck: ChartTitleCheck = { exits: false, range: [0, 0] }
  if (row !== undefined && column !== undefined && row > 0) {
    for (let i = row; i >= 0; i--) {
      if (isTitleText(chartData[i]?.[column])) {
        rowCheck = { exits: true, range: [0, i] }
        break
      }
    }
  }
  let colCheck: ChartTitleCheck = { exits: false, range: [0, 0] }
  if (row !== undefined && column !== undefined && column > 0) {
    for (let i = column; i >= 0; i--) {
      const cell = chartData[row]?.[i]
      if (isTitleText(cell) || isDateCell(cell)) {
        colCheck = { exits: true, range: [0, i] }
        break
      }
    }
  }
  if (rowCheck.range[1] + 1 === chartData.length) rowCheck = { exits: false, range: [0, 0] }
  if (colCheck.range[1] + 1 === (chartData[0]?.length ?? 0))
    colCheck = { exits: false, range: [0, 0] }
  return [rowCheck, colCheck]
}

/** 按标题行、标题列把数据区域划分成标题、行标题、列标题、内容 */
export const splitRange = (
  chartData: any[][],
  rangeArray: any[],
  rowCheck: ChartTitleCheck,
  colCheck: ChartTitleCheck
): ChartSplit => {
  const lastRow = chartData.length - 1
  const lastColumn = (chartData[0]?.length ?? 1) - 1
  const range = rangeArray?.[0]
  if (colCheck?.exits && rowCheck?.exits) {
    return {
      title: { row: rowCheck.range, column: colCheck.range },
      rowtitle: { row: rowCheck.range, column: [colCheck.range[1] + 1, lastColumn] },
      coltitle: { row: [rowCheck.range[1] + 1, lastRow], column: colCheck.range },
      content: {
        row: [rowCheck.range[1] + 1, lastRow],
        column: [colCheck.range[1] + 1, lastColumn]
      },
      type: 'normal',
      range
    }
  }
  if (colCheck?.exits) {
    return {
      title: null,
      rowtitle: null,
      coltitle: { row: [0, lastRow], column: colCheck.range },
      content: { row: [0, lastRow], column: [colCheck.range[1] + 1, lastColumn] },
      type: 'leftright',
      range
    }
  }
  if (rowCheck?.exits) {
    return {
      title: null,
      rowtitle: { row: rowCheck.range, column: [0, lastColumn] },
      coltitle: null,
      content: { row: [rowCheck.range[1] + 1, lastRow], column: [0, lastColumn] },
      type: 'topbottom',
      range
    }
  }
  return {
    title: null,
    rowtitle: null,
    coltitle: null,
    content: { row: [0, lastRow], column: [0, lastColumn] },
    type: 'contentonly',
    range
  }
}

/** 单元格的值：对象取 v，没有时为空串 */
const cellValue = (chartData: any[][], row: number, column: number) => {
  const cell = chartData[row]?.[column]
  let value: any = null
  if (cell != null) {
    value = typeof cell === 'object' ? (cell.v != null ? cell.v : cell) : cell
  }
  if (value === undefined || value === null || typeof value === 'object') value = ''
  return value
}

/** 值的类型：date、num、string，同原插件（含中文的不算数字） */
const valueType = (value: any) => {
  if (value instanceof Date) return 'date'
  return isNaN(parseFloat(value)) || /[一-龥]|[︰-ﾠ]/.test(String(value)) ? 'string' : 'num'
}

/** 多行（列）标题拼成一个文字：分类名用换行拼，系列名用空格拼 */
const joinTitle = (
  chartData: any[][],
  rows: number[],
  columns: number[],
  byRow: boolean,
  separator: string
) => {
  const result: string[] = []
  if (byRow) {
    for (let r = rows[0]; r <= rows[1]; r++) {
      const parts: any[] = []
      for (let c = columns[0]; c <= columns[1]; c++) parts.push(cellValue(chartData, r, c))
      result.push(parts.join(separator))
    }
  } else {
    for (let c = columns[0]; c <= columns[1]; c++) {
      const parts: any[] = []
      for (let r = rows[0]; r <= rows[1]; r++) parts.push(cellValue(chartData, r, c))
      result.push(parts.join(separator))
    }
  }
  return result
}

/**
 * 由单元格数据与区域划分生成系列缓存。
 * 不转置：每一行是一个分类、每一列是一个系列（行标题是系列名，列标题是分类名）；转置：每一列是一个分类、每一行是一个系列。
 * 没有系列名时叫「系列1、系列2…」，没有分类名时是 1、2、3…
 */
export const buildCache = (
  chartData: any[][],
  split: ChartSplit,
  transpose: boolean
): ChartCache => {
  const cache: ChartCache = {}
  const content = split.content
  const rowCount = content.row[1] - content.row[0] + 1
  const columnCount = content.column[1] - content.column[0] + 1
  // 1. 内容：series[分类][系列]
  const series: any[][] = []
  const types: Record<number, string> = {}
  if (transpose) {
    for (let c = content.column[0]; c <= content.column[1]; c++) {
      const line: any[] = []
      for (let r = content.row[0]; r <= content.row[1]; r++) {
        const value = cellValue(chartData, r, c)
        line.push(value)
        if (c === content.column[0]) types[r - content.row[0]] = valueType(value)
      }
      series.push(line)
    }
  } else {
    for (let r = content.row[0]; r <= content.row[1]; r++) {
      const line: any[] = []
      for (let c = content.column[0]; c <= content.column[1]; c++) {
        const value = cellValue(chartData, r, c)
        line.push(value)
        if (r === content.row[0]) types[c - content.column[0]] = valueType(value)
      }
      series.push(line)
    }
  }
  cache.series = series
  cache.series_tpye = types
  // 2. 标题：行标题、列标题哪个是系列名、哪个是分类名，随转置对调
  const rowTitles = split.rowtitle
    ? joinTitle(chartData, split.rowtitle.row, split.rowtitle.column, false, transpose ? '\n' : ' ')
    : null
  const columnTitles = split.coltitle
    ? joinTitle(chartData, split.coltitle.row, split.coltitle.column, true, transpose ? ' ' : '\n')
    : null
  const names = (count: number) => Array.from({ length: count }, (_, i) => '系列' + (i + 1))
  const numbers = (count: number) => Array.from({ length: count }, (_, i) => i + 1)
  if (transpose) {
    cache.xAxis = rowTitles ?? numbers(columnCount)
    cache.label = columnTitles ?? names(rowCount)
  } else {
    cache.label = rowTitles ?? names(columnCount)
    cache.xAxis = columnTitles ?? numbers(rowCount)
  }
  cache.title = {
    text:
      split.type === 'normal' && split.title
        ? cellValue(chartData, split.title.row[0], split.title.column[0])
        : '图表标题'
  }
  return cache
}

/** 系列顺序 {原系列下标: 显示位置, length: 系列数}：是 count 个系列的排列时返回它，否则返回原顺序 */
export const seriesOrder = (order: any, count: number): Record<string, number> => {
  const identity: Record<string, number> = { length: count }
  for (let i = 0; i < count; i++) identity[i] = i
  if (!order || order.length !== count) return identity
  const used = new Set<number>()
  for (let i = 0; i < count; i++) {
    const position = order[i]
    if (!Number.isInteger(position) || position < 0 || position >= count || used.has(position))
      return identity
    used.add(position)
  }
  return order
}

/** 按系列顺序重排：第 i 项放到第 order[i] 位 */
const reorder = (list: any[], order: Record<string, number>) => {
  if (list.length === 0 || list.length !== order.length) return list
  const result: any[] = []
  for (let i = 0; i < list.length; i++) result[order[i]] = list[i]
  return result
}

/** 行列互换，缺的补空串 */
const transposeMatrix = (matrix: any[][]) => {
  const result: any[][] = []
  for (let c = 0; c < (matrix[0]?.length ?? 0); c++) {
    const line: any[] = []
    for (let r = 0; r < matrix.length; r++) {
      line.push(matrix[r] != null && matrix[r][c] != null ? matrix[r][c] : '')
    }
    result.push(line)
  }
  return result
}

/** 新系列的默认样式，同原插件 */
const newSeriesItem = () => ({
  itemStyle: { color: null, borderColor: '#000', borderType: 'solid', borderWidth: 1 },
  lineStyle: { color: null, width: 1, type: 'solid' }
})

/**
 * 把系列缓存写进图表设置的 defaultOption：分类轴的数据、各系列的数据与名称。
 * 系列数不变时在原有系列上只换数据与名称，作者给各系列设的样式保留；系列数变了则按默认样式重建
 */
export const applySeries = (
  defaultOption: Record<string, any>,
  cache: ChartCache,
  order: Record<string, number>,
  chartType: string,
  chartStyle: string
) => {
  const axis = defaultOption.axis
  // 1. 分类轴：条形图的分类在纵轴，其他在横轴
  if (cache.xAxis && axis) {
    if (chartType === 'bar') {
      axis.yAxisLeft.data = cache.xAxis
      axis.yAxisLeft.type = 'category'
      axis.xAxisDown.type = 'value'
      delete axis.xAxisDown.data
    } else {
      axis.xAxisDown.data = cache.xAxis
      axis.xAxisDown.type = 'category'
      axis.yAxisLeft.type = 'value'
      delete axis.yAxisLeft.data
    }
  }
  if (!cache.series) return
  // 2. 系列数据：按系列顺序重排后转成 [系列][分类]
  const seriesData = transposeMatrix(cache.series.map((line) => reorder(line, order)))
  const labels = reorder(cache.label ?? [], order)
  defaultOption.legend = defaultOption.legend ?? {}
  defaultOption.legend.data = labels
  defaultOption.seriesData = seriesData
  if (!Array.isArray(defaultOption.series)) defaultOption.series = []
  // 3. 饼图：只画排在第一位的系列，每个分类是一块
  if (chartType === 'pie') {
    const first = seriesData[0] ?? []
    const data = first.map((value: any, i: number) => {
      const positive = Number(value) > 0
      return {
        value: positive ? value : '',
        name: positive ? cache.xAxis?.[i] : '',
        label: {},
        labelLine: { lineStyle: {} },
        itemStyle: {}
      }
    })
    const exists = defaultOption.series[0]?.type === 'pie' ? defaultOption.series[0] : null
    const pie: Record<string, any> = exists ?? {
      type: 'pie',
      radius: ['0%', '75%'],
      dataLabels: {},
      seLabel: {},
      seLine: {},
      roseType: false
    }
    pie.name = labels[0]
    pie.data = data.map((item: any, i: number) => ({ ...(exists?.data?.[i] ?? {}), ...item }))
    if (!exists && chartStyle === 'split') {
      pie.data.forEach((item: any) => {
        item.selected = 'true'
        item.selectedOffset = 5
      })
    }
    if (!exists && chartStyle === 'ring') {
      pie.radius = ['50%', '85%']
      pie.avoidLabelOverlap = false
      pie.label = { show: true, position: 'outside' }
      pie.emphasis = { label: { show: true, fontSize: 16, fontWeight: 'bold' } }
    }
    defaultOption.series = [pie]
    return
  }
  // 4. 折线、面积、柱状、条形
  const reuse =
    defaultOption.series.length === seriesData.length &&
    defaultOption.series.every((item: any) => item?.type !== 'pie')
  const echartsType = chartType === 'line' || chartType === 'area' ? 'line' : 'bar'
  defaultOption.series = seriesData.map((data, i) => {
    if (reuse) {
      const item = defaultOption.series[i]
      item.data = data
      item.name = labels[i]
      item.type = echartsType
      return item
    }
    const item: Record<string, any> = {
      ...newSeriesItem(),
      data,
      type: echartsType,
      name: labels[i],
      markPoint: { data: [] },
      markLine: { data: [] },
      markArea: { data: [] }
    }
    if (chartType === 'line' && chartStyle === 'smooth') item.smooth = true
    if (chartType === 'line' && chartStyle === 'label') {
      item.label = { show: true, formatter: '{c}', fontSize: 10, distance: 1 }
    }
    if (chartType === 'area') item.areaStyle = {}
    if (chartType !== 'line' && chartStyle === 'stack') item.stack = '示例'
    return item
  })
}

/** 新图表的 defaultOption 模板，同原插件的初始值 */
export const createDefaultOption = (): Record<string, any> => {
  const label = () => ({
    fontSize: 12,
    color: '#333',
    fontFamily: 'sans-serif',
    fontGroup: [],
    cusFontSize: 12
  })
  const axis = (show: boolean, name: string) => ({
    show,
    title: {
      showTitle: false,
      text: '',
      nameGap: 15,
      rotate: 0,
      label: label(),
      fzPosition: 'end'
    },
    name,
    inverse: false,
    tickLine: { show: true, width: 1, color: 'auto' },
    tick: { show: true, position: 'outside', length: 5, width: 1, color: 'auto' },
    tickLabel: {
      show: true,
      label: label(),
      rotate: 0,
      prefix: '',
      suffix: '',
      optimize: 0,
      distance: 0,
      min: null,
      max: null,
      ratio: 1,
      digit: 'auto'
    },
    netLine: {
      show: false,
      width: 1,
      type: 'solid',
      color: 'auto',
      interval: { value: 'auto', cusNumber: 0 }
    },
    netArea: {
      show: false,
      interval: { value: 'auto', cusNumber: 0 },
      colorOne: 'auto',
      colorTwo: 'auto'
    }
  })
  return {
    title: {
      show: false,
      text: '默认标题',
      label: label(),
      position: { value: 'left-top', offsetX: 40, offsetY: 50 }
    },
    subtitle: { show: false, text: '', label: label(), distance: { value: 'auto', cusGap: 40 } },
    config: {
      color: 'transparent',
      fontFamily: 'Sans-serif',
      grid: { value: 'normal', top: 5, left: 10, right: 20, bottom: 10 }
    },
    legend: {
      show: true,
      selectMode: 'multiple',
      label: label(),
      position: { value: 'left-top', offsetX: 40, offsetY: 50, direction: 'horizontal' },
      width: { value: 'auto', cusSize: 25 },
      height: { value: 'auto', cusSize: 14 },
      distance: { value: 'auto', cusGap: 10 },
      itemGap: 10,
      data: []
    },
    tooltip: {
      show: true,
      label: label(),
      backgroundColor: 'rgba(50,50,50,0.7)',
      triggerOn: 'mousemove',
      triggerType: 'item',
      axisPointer: { type: 'line', style: { color: '#555', width: 'normal', type: 'solid' } },
      position: 'auto'
    },
    axis: {
      axisType: 'xAxisDown',
      xAxisUp: axis(false, '显示X轴'),
      xAxisDown: { ...axis(true, '显示X轴'), type: 'category', data: [] },
      yAxisLeft: { ...axis(true, '显示Y轴'), type: 'value' },
      yAxisRight: axis(false, '显示Y轴')
    },
    series: [],
    seriesData: []
  }
}

/**
 * 按图表设置里的单元格数据 chartData、标题行列、转置与系列顺序，重新生成系列缓存与各系列（在副本上改，返回新的图表设置）。
 * 查看器拿到后端展开后的 chartData 时、设计器里数据或设置变化时调用
 *
 * @param detect 是否重新识别标题行列：新建图表、改了数据区域时为 true；其余沿用设置里的
 */
export const refreshChartOptions = (
  chartOptions: Record<string, any>,
  detect = false
): Record<string, any> => {
  const options = clone(chartOptions)
  const chartData: any[][] = Array.isArray(options.chartData) ? options.chartData : []
  if (chartData.length === 0 || !Array.isArray(chartData[0]) || chartData[0].length === 0) {
    return options
  }
  const [, chartType = 'line', chartStyle = 'default'] = String(options.chartAllType || '').split(
    '|'
  )
  if (detect || !options.rangeRowCheck || !options.rangeColCheck) {
    const [rowCheck, colCheck] = detectTitle(chartData)
    options.rangeRowCheck = rowCheck
    options.rangeColCheck = colCheck
  }
  const split = splitRange(
    chartData,
    options.rangeArray ?? [],
    options.rangeRowCheck,
    options.rangeColCheck
  )
  options.rangeSplitArray = split
  const cache = buildCache(chartData, split, !!options.rangeConfigCheck)
  options.chartDataCache = cache
  const order = seriesOrder(options.chartDataSeriesOrder, cache.series?.[0]?.length ?? 0)
  options.chartDataSeriesOrder = order
  options.defaultOption = options.defaultOption ?? createDefaultOption()
  applySeries(options.defaultOption, cache, order, chartType, chartStyle)
  return options
}

/**
 * 新建图表设置
 *
 * @param chartData 数据区域各单元格 {v, m}
 * @param rangeArray 数据区域 [{row: [起, 止], column: [起, 止]}]
 * @param rangeTxt 数据区域的文字，如 A1:C4
 */
export const createChartOptions = (
  chartId: string,
  chartAllType: string,
  chartData: any[][],
  rangeArray: any[],
  rangeTxt: string
): Record<string, any> => {
  const [chartPro, chartType, chartStyle] = chartAllType.split('|')
  return refreshChartOptions(
    {
      chart_id: chartId,
      chartAllType,
      chartPro,
      chartType,
      chartStyle,
      chartData,
      rangeArray,
      rangeTxt,
      rangeConfigCheck: false,
      defaultOption: createDefaultOption()
    },
    true
  )
}

/** 换图表类型或样式：各系列按新类型的默认样式重建 */
export const changeChartType = (
  chartOptions: Record<string, any>,
  chartAllType: string
): Record<string, any> => {
  const options = clone(chartOptions)
  const [chartPro, chartType, chartStyle] = chartAllType.split('|')
  Object.assign(options, { chartAllType, chartPro, chartType, chartStyle })
  if (options.defaultOption) options.defaultOption.series = []
  return refreshChartOptions(options)
}

/** 文字样式：字号（自定义时取 cusFontSize）、颜色、粗体、斜体 */
const textStyle = (label: Record<string, any> | undefined, base: Record<string, any>) => {
  const style: Record<string, any> = { ...base }
  if (!label) return style
  const group: string[] = Array.isArray(label.fontGroup) ? label.fontGroup : []
  if (group.includes('bold')) style.fontWeight = 'bold'
  if (group.includes('italic')) style.fontStyle = 'italic'
  if (label.color) style.color = label.color
  const size = label.fontSize === 'custom' ? label.cusFontSize : label.fontSize
  if (Number(size) > 0) style.fontSize = Number(size)
  return style
}

/** 位置「left-top」拆成 left、top；custom 时取偏移量 */
const position = (value: Record<string, any> | undefined, percent: boolean) => {
  if (!value) return { left: 'auto', top: 'auto' }
  if (value.value === 'custom') {
    return percent
      ? { left: value.offsetX + '%', top: value.offsetY + '%' }
      : { left: value.offsetX, top: value.offsetY }
  }
  const [left = 'auto', top = 'auto'] = String(value.value || '').split('-')
  return { left, top }
}

const pick = (map: Record<string, any>, key: any, fallback: any) =>
  key in map ? map[key] : fallback

/** 线的颜色：原设置里的 auto 在 ECharts 4 下落到各自的缺省色 */
const lineColor = (color: any, fallback: string) => (!color || color === 'auto' ? fallback : color)

/** 一条坐标轴的 ECharts 配置 */
const toAxis = (config: Record<string, any>, valueAxis: boolean) => {
  const tickLabel = config.tickLabel ?? {}
  const ratio = Number(tickLabel.ratio) || 1
  const axis: Record<string, any> = {
    type: config.type,
    show: !!config.show,
    name: config.title?.text ?? '',
    nameTextStyle: textStyle(config.title?.label, {
      color: '#333',
      fontStyle: 'normal',
      fontWeight: 'normal',
      fontSize: 12
    }),
    nameLocation: config.title?.fzPosition || 'end',
    inverse: !!config.inverse,
    // 原插件把「标题旋转」写进了 nameGap，照旧
    nameGap: config.title?.rotate ?? 15,
    axisLine: {
      show: config.tickLine?.show !== false,
      lineStyle: {
        width: config.tickLine?.width ?? 1,
        color: lineColor(config.tickLine?.color, '#333'),
        type: 'solid'
      }
    },
    axisTick: {
      show: config.tick?.show !== false,
      inside: config.tick?.position === 'inside',
      length: config.tick?.length ?? 5,
      lineStyle: {
        width: config.tick?.width ?? 1,
        color: lineColor(config.tick?.color, '#333'),
        type: 'solid'
      }
    },
    axisLabel: {
      show: tickLabel.show !== false,
      rotate: tickLabel.rotate ?? 0,
      color: '#333',
      fontSize: 12
    },
    splitLine: {
      show: !!config.netLine?.show,
      lineStyle: {
        width: config.netLine?.width ?? 1,
        color: lineColor(config.netLine?.color, '#ccc'),
        type: config.netLine?.type || 'solid'
      }
    },
    splitArea: {
      show: !!config.netArea?.show,
      areaStyle: {
        color: [
          lineColor(config.netArea?.colorOne, 'rgba(250,250,250,0.3)'),
          lineColor(config.netArea?.colorTwo, 'rgba(200,200,200,0.3)')
        ]
      }
    }
  }
  if (Array.isArray(config.data)) axis.data = config.data
  if (valueAxis) {
    if (tickLabel.min != null && tickLabel.min !== 'auto') axis.min = tickLabel.min
    if (tickLabel.max != null && tickLabel.max !== 'auto') axis.max = tickLabel.max
    axis.axisLabel.formatter = (value: number) => {
      const scaled = Math.round(Number(value) * ratio * 1e10) / 1e10
      const text =
        tickLabel.digit === 'auto' || tickLabel.digit == null
          ? String(scaled)
          : scaled.toFixed(Number(tickLabel.digit))
      return (tickLabel.prefix ?? '') + text + (tickLabel.suffix ?? '')
    }
  } else {
    axis.axisLabel.interval = tickLabel.optimize ?? 0
    axis.axisLabel.formatter = (value: any) =>
      (tickLabel.prefix ?? '') + value + (tickLabel.suffix ?? '')
  }
  return axis
}

/** 图表设置转成 ECharts 配置，逻辑同原插件；series 直接取 defaultOption.series（由 refreshChartOptions 生成） */
export const toEChartsOption = (chartOptions: Record<string, any>): Record<string, any> => {
  const [, chartType = 'line'] = String(chartOptions.chartAllType || '').split('|')
  const config = chartOptions.defaultOption ?? createDefaultOption()
  const title = config.title ?? {}
  const subtitle = config.subtitle ?? {}
  const legend = config.legend ?? {}
  const tooltip = config.tooltip ?? {}
  const option: Record<string, any> = {
    color: ECHARTS4_COLORS,
    backgroundColor: 'transparent',
    textStyle: { fontFamily: 'sans-serif' },
    animation: true,
    title: {
      show: !!title.show,
      text: (title.label?.fontGroup ?? []).includes('vertical')
        ? String(title.text ?? '')
            .split('')
            .join('\n')
        : title.text,
      subtext: subtitle.text ?? '',
      textStyle: textStyle(title.label, {
        fontSize: 12,
        color: '#333',
        fontFamily: 'sans-serif',
        fontStyle: 'normal',
        fontWeight: 'normal'
      }),
      subtextStyle: textStyle(subtitle.label, {
        fontSize: 12,
        color: '#aaa',
        fontFamily: 'sans-serif',
        fontStyle: 'normal',
        fontWeight: 'normal'
      }),
      ...position(title.position, true),
      itemGap: pick(
        { auto: 10, far: 30, close: 5, normal: 20, custom: subtitle.distance?.cusGap },
        subtitle.distance?.value,
        10
      )
    },
    tooltip: {
      show: tooltip.show !== false,
      trigger: tooltip.triggerType || 'item',
      triggerOn: tooltip.triggerOn || 'mousemove|click',
      textStyle: textStyle(tooltip.label, {
        color: '#fff',
        fontStyle: 'normal',
        fontWeight: 'normal',
        fontSize: 14
      }),
      backgroundColor: tooltip.backgroundColor || 'rgba(50,50,50,0.7)',
      borderWidth: 0,
      axisPointer: {
        type: tooltip.axisPointer?.type || 'line',
        lineStyle: {
          type: tooltip.axisPointer?.style?.type || 'solid',
          width: Number(tooltip.axisPointer?.style?.width) || 1,
          color: tooltip.axisPointer?.style?.color || '#555'
        }
      },
      ...(tooltip.position && tooltip.position !== 'auto' ? { position: tooltip.position } : {})
    },
    legend: {
      show: legend.show !== false,
      textStyle: textStyle(legend.label, {
        color: '#333',
        fontStyle: 'normal',
        fontWeight: 'normal',
        fontSize: 12
      }),
      ...position(legend.position, false),
      orient: legend.position?.direction || 'horizontal',
      itemWidth: pick(
        { auto: 25, big: 45, medium: 18, small: 10, custom: legend.width?.cusSize },
        legend.width?.value,
        25
      ),
      itemHeight: pick(
        { auto: 14, big: 30, medium: 20, small: 10, custom: legend.height?.cusSize },
        legend.height?.value,
        14
      ),
      itemGap: pick(
        { auto: 10, far: 20, near: 5, general: 15, custom: legend.distance?.cusGap },
        legend.distance?.value,
        10
      )
    },
    series: clone(Array.isArray(config.series) ? config.series : [])
  }
  // 系列里没有指定的颜色按调色板取（ECharts 6 不认 null 颜色的写法）。
  // 折线、面积的数据点：ECharts 4 画成线色的线加描边色（默认黑）的空心小圆点，ECharts 6 的空心圆点不认描边色，
  // 这里显式写成白底圆点加描边，图例同样处理，外观与原来一致
  const legendData: any[] = []
  option.series.forEach((item: Record<string, any>, index: number) => {
    const palette = ECHARTS4_COLORS[index % ECHARTS4_COLORS.length]
    if (item.type === 'pie') {
      delete item.itemStyle
      for (const data of item.data ?? []) {
        if (data.selected === 'true') data.selected = true
        for (const key of ['label', 'labelLine', 'itemStyle']) {
          if (
            key === 'labelLine' &&
            data[key]?.lineStyle &&
            Object.keys(data[key].lineStyle).length === 0
          ) {
            delete data[key].lineStyle
          }
          if (data[key] && Object.keys(data[key]).length === 0) delete data[key]
        }
      }
      if (item.data?.some((data: any) => data.selectedOffset)) {
        item.selectedMode = 'multiple'
        item.selectedOffset = 5
      }
      return
    }
    const lineStyle = { ...(item.lineStyle ?? {}) }
    const itemStyle = { ...(item.itemStyle ?? {}) }
    const color = itemStyle.color ?? lineStyle.color ?? palette
    if (item.type === 'line') {
      item.lineStyle = { ...lineStyle, color: lineStyle.color ?? color }
      item.symbol = item.symbol ?? 'circle'
      item.symbolSize = item.symbolSize ?? 4
      item.itemStyle = {
        ...itemStyle,
        color: '#fff',
        borderColor: itemStyle.borderColor || '#000',
        borderWidth: itemStyle.borderWidth ?? 1
      }
      if (item.areaStyle) item.areaStyle = { color, opacity: 0.7, ...item.areaStyle }
      legendData.push({
        name: item.name,
        itemStyle: { color: '#fff', borderColor: color, borderWidth: 1 },
        lineStyle: { color, width: 1 }
      })
    } else {
      delete lineStyle.color
      item.lineStyle = lineStyle
      item.itemStyle = { ...itemStyle, color }
      legendData.push({ name: item.name })
    }
  })
  if (legendData.length > 0) option.legend.data = legendData
  if (chartType !== 'pie') {
    const axis = config.axis ?? {}
    const valueOnX = chartType === 'bar'
    option.grid = { left: '10%', right: '10%', top: 60, bottom: 60 }
    option.xAxis = [
      toAxis(axis.xAxisDown ?? {}, valueOnX),
      toAxis({ ...(axis.xAxisUp ?? {}), type: axis.xAxisUp?.type }, false)
    ]
    option.yAxis = [
      toAxis(axis.yAxisLeft ?? {}, !valueOnX),
      toAxis({ ...(axis.yAxisRight ?? {}), type: axis.yAxisRight?.type }, false)
    ]
    // 不显示的上轴、右轴没有类型时 ECharts 6 会报错，补成与主轴相同的类型
    option.xAxis[1].type = option.xAxis[1].type || option.xAxis[0].type || 'category'
    option.yAxis[1].type = option.yAxis[1].type || option.yAxis[0].type || 'value'
    option.xAxis[1].position = 'top'
    option.yAxis[1].position = 'right'
    if (option.xAxis[1].type === 'category' && !option.xAxis[1].data)
      option.xAxis[1].data = option.xAxis[0].data ?? []
    if (option.yAxis[1].type === 'category' && !option.yAxis[1].data)
      option.yAxis[1].data = option.yAxis[0].data ?? []
  }
  return option
}

/** 数据区域的文字：{row: [0, 2], column: [0, 1]} → A1:B3 */
export const rangeText = (range: { row: number[]; column: number[] }) => {
  const letters = (column: number) => {
    let text = ''
    for (let c = column; c >= 0; c = Math.floor(c / 26) - 1) {
      text = String.fromCharCode(65 + (c % 26)) + text
    }
    return text
  }
  const start = letters(range.column[0]) + (range.row[0] + 1)
  const end = letters(range.column[1]) + (range.row[1] + 1)
  return start === end ? start : start + ':' + end
}

/** 新图表的编号，格式同原插件：chart_ + 12 位随机字符 + _ + 时间戳 */
export const newChartId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let random = ''
  for (let i = 0; i < 12; i++) random += chars.charAt(Math.floor(Math.random() * chars.length))
  return 'chart_' + random + '_' + Date.now()
}
