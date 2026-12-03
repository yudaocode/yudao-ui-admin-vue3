/**
 * AJ Excel 快照与资源包通用 XLSX 编解码（io.encodeXlsx、decodeXlsx）之间的公式、图表转换；纯函数，不碰表格引擎、不请求后台，用法见 xlsxIo.ts。
 *
 * 通用编解码认两样：单元格的 f（写成 <f> 与缓存值 <v>）；快照顶层 __templateMetadata.charts 里的通用图表描述（同 yudao-univer 的
 * ISheetFloatingChart：分类区域、数值区域各一块，每个数值列一个系列，系列名取数值区域上方一格），其中柱形、条形、折线、饼、圆环图读写成原生图表。
 * 1. 浏览器导出（toEncodableSnapshot）：只用查看器这一版预览快照（后台、匿名分享各自按同一权限展开、重算好的），不重新取数、不带模板：
 *    1.1 公式：预览的公式格值是服务端 POI 重算的结果，展开后改写过引用的公式在 custom.ajFormula（后端 AjUniverSnapshotWriter），
 *        写回 f，值留作缓存，同服务端导出的 xlsx；
 *    1.2 图表：AjExcelChart 浮动图表带重算后的 chartData 与区域划分（后端 AjExcelChartUtil#refreshCharts），按服务端导出 xlsx 的口径
 *        （AjExcelChartUtil#writeChart：不转置时每个内容列一个系列，系列名取标题行、分类取标题列）转成通用图表描述，引用工作表里同一块单元格。
 *        通用描述表达不了的（转置、系列调过顺序、多行列标题、没有分类列、数值区有文本、各列展开行数不同、平滑等样式、隐藏图例）逐个列出原因，
 *        整次导出失败，不静默丢弃；配色、图例位置、字体等外观用 Excel 的默认值，同服务端导出
 * 2. 浏览器导入（fromNativeCharts）：编解码还原的通用图表描述转成 AjExcelChart（同设计器「插入图表」的图表设置），数据区域须在图表所在的工作表里，
 *    且是「左侧一列分类、紧挨着的若干列数值、上方可有一行系列名」的矩形；转不了的逐个列出原因，作为未导入项
 */
import {
  AJ_EXCEL_CHART_TYPES,
  createChartOptions,
  newChartId,
  rangeText,
  refreshChartOptions
} from './excelChart'

/** 通用图表描述里这里读写的部分，同 yudao-univer 的 ISheetFloatingChart */
export interface NativeSheetChart {
  id: string
  sheetId?: string
  sourceSheetId?: string
  isChartSheet?: boolean
  title: string
  chartType: string
  categoryRange: string
  valueRange: string
  left: number
  top: number
  width: number
  height: number
  plotVisibleOnly?: boolean
  anchorType?: 'oneCell' | 'twoCell'
  [key: string]: any
}

/** 绘图资源的名称、浮动 DOM 的绘图类型、AJ 图表的组件键，同 univerWorkbench.ts 与后端 AjUniverSnapshotUtil */
const RESOURCE_DRAWING = 'SHEET_DRAWING_PLUGIN'
const DRAWING_TYPE_DOM = 8
const AJ_CHART_COMPONENT_KEY = 'AjExcelChart'
/** 预览公式的键，同后端 AjUniverSnapshotUtil#KEY_PREVIEW_FORMULA */
const PREVIEW_FORMULA_KEY = 'ajFormula'
/** 布尔值的单元格类型，同 Univer 的 CellValueType.BOOLEAN */
const CELL_TYPE_BOOLEAN = 3
/** 绘图项缓存位置里的行号栏宽、列标栏高（像素），同后端 AjUniverSnapshotWriter#headerSize 的缺省值；Univer 载入时按锚点重新摆放 */
const ROW_HEADER_WIDTH = 46
const COLUMN_HEADER_HEIGHT = 20
/** 通用编解码换算像素位置时的缺省列宽、行高，同 yudao-univer 的 xlsx-chart-ooxml */
const CODEC_COLUMN_WIDTH = 88
const CODEC_ROW_HEIGHT = 24

/** AJ 图表的「类型|样式」与通用图表类型：只列两边都能原样表达的（服务端导出的平滑、数据标签、面积、分离型饼图，通用描述里没有） */
const CHART_TYPE_PAIRS: [string, string][] = [
  ['column|default', 'column'],
  ['column|stack', 'columnStacked'],
  ['bar|default', 'bar'],
  ['bar|stack', 'barStacked'],
  ['line|default', 'line'],
  ['pie|default', 'pie'],
  ['pie|ring', 'doughnut']
]

interface CellRange {
  row: [number, number]
  column: [number, number]
}

/** 行列尺寸：rowData、columnData 及缺省行高列宽 */
type SheetGeometry = {
  rowData?: Record<string, any>
  columnData?: Record<string, any>
  defaultRowHeight?: number
  defaultColumnWidth?: number
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

const isEmpty = (value: any) => value === undefined || value === null || value === ''

/** 单元格的文字：有值取值，富文本取文档的文字（去掉结尾的段落符） */
const cellText = (cell: any): any => {
  if (!cell) return undefined
  if (!isEmpty(cell.v)) return cell.v
  const stream = cell.p?.body?.dataStream
  return typeof stream === 'string' ? stream.replace(/\r?\n$/, '').replace(/\r/g, '\n') : cell.v
}

/** 两个单元格值是否相同：数字按数值比，其余按文字比（换行统一成 \n），都为空也算相同 */
const sameValue = (a: any, b: any) => {
  if (isEmpty(a) || isEmpty(b)) return isEmpty(a) && isEmpty(b)
  if (typeof a === 'number' || typeof b === 'number') return Number(a) === Number(b)
  const text = (value: any) => String(value).replace(/\r\n?/g, '\n')
  return text(a) === text(b)
}

/** 行高（列宽）：隐藏的为 0，没有设置时用缺省值；通用编解码换算锚点用同一口径 */
const axisSize = (geometry: SheetGeometry, index: number, isRow: boolean) => {
  const item = (isRow ? geometry.rowData : geometry.columnData)?.[index]
  if (item?.hd === 1) return 0
  const size = isRow ? item?.h : item?.w
  if (typeof size === 'number') return size
  return isRow
    ? (geometry.defaultRowHeight ?? CODEC_ROW_HEIGHT)
    : (geometry.defaultColumnWidth ?? CODEC_COLUMN_WIDTH)
}

/** 锚点（所在的格与格内偏移）→ 工作表内容区的像素位置 */
const anchorToPx = (geometry: SheetGeometry, from: Record<string, any>) => {
  let x = Number(from.columnOffset) || 0
  for (let c = 0; c < (Number(from.column) || 0); c++) x += axisSize(geometry, c, false)
  let y = Number(from.rowOffset) || 0
  for (let r = 0; r < (Number(from.row) || 0); r++) y += axisSize(geometry, r, true)
  return { x, y }
}

/** 像素位置 → 锚点，anchorToPx 的反向 */
const pxToAnchor = (geometry: SheetGeometry, x: number, y: number) => {
  const locate = (target: number, isRow: boolean) => {
    let index = 0
    let start = 0
    // 上限同 xlsx 的最大行列，防止尺寸全为 0（都隐藏）时死循环
    const max = isRow ? 1_048_575 : 16_383
    while (index < max && start + axisSize(geometry, index, isRow) <= target) {
      start += axisSize(geometry, index, isRow)
      index++
    }
    return [index, Math.max(0, target - start)]
  }
  const [column, columnOffset] = locate(x, false)
  const [row, rowOffset] = locate(y, true)
  return { column, columnOffset, row, rowOffset }
}

/** 列号转字母：0 → A */
const columnLetters = (column: number) =>
  rangeText({ row: [0, 0], column: [column, column] }).replace(/\d+$/, '')

/** 字母转列号：A → 0 */
const columnIndex = (letters: string) =>
  letters.split('').reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1

/** 解析 'Sheet 1'!$A$2:$A$9、Sheet1!B2、B2:C9（只认一块区域）；解析不了时返回 null */
const parseRangeRef = (
  ref: string | undefined
): { sheetName?: string; range: CellRange } | null => {
  const matched = String(ref ?? '')
    .trim()
    .match(/^(?:(?:'((?:[^']|'')+)'|([^'!]+))!)?\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/i)
  if (!matched) return null
  const sheetName = matched[1] !== undefined ? matched[1].replace(/''/g, "'") : matched[2]
  const rows = [Number(matched[4]) - 1, Number(matched[6] ?? matched[4]) - 1]
  const columns = [
    columnIndex(matched[3].toUpperCase()),
    columnIndex((matched[5] ?? matched[3]).toUpperCase())
  ]
  if (rows.some((n) => n < 0) || columns.some((n) => n < 0)) return null
  return {
    sheetName,
    range: {
      row: [Math.min(rows[0], rows[1]), Math.max(rows[0], rows[1])],
      column: [Math.min(columns[0], columns[1]), Math.max(columns[0], columns[1])]
    }
  }
}

/** 区域写成不带工作表名的 A1 引用：A3:A4；一格时为 A3 */
const formatRange = (range: CellRange) =>
  `${columnLetters(range.column[0])}${range.row[0] + 1}` +
  (range.row[0] === range.row[1] && range.column[0] === range.column[1]
    ? ''
    : `:${columnLetters(range.column[1])}${range.row[1] + 1}`)

/** AJ 图表类型、样式的显示名，如「平滑折线图」；不认识时原样返回 */
const chartTypeLabel = (type: string, style: string) => {
  const group = AJ_EXCEL_CHART_TYPES.find((item) => item.type === type)
  const found = group?.styles.find((item) => item.style === style)
  return found?.name ?? (type ? `${type}|${style}` : '未设置')
}

/** 读绘图资源 { 工作表编号: { data: { 绘图编号: 绘图项 }, order: [绘图编号] } }；没有或解析失败时为 null */
const readDrawings = (snapshot: Record<string, any>): Record<string, any> | null => {
  const resource = (snapshot.resources ?? []).find((item: any) => item?.name === RESOURCE_DRAWING)
  if (!resource?.data) return null
  try {
    const drawings = JSON.parse(resource.data)
    return drawings && typeof drawings === 'object' ? drawings : null
  } catch {
    return null
  }
}

/** 写回绘图资源：没有时新增 */
const writeDrawings = (snapshot: Record<string, any>, drawings: Record<string, any>) => {
  if (!Array.isArray(snapshot.resources)) snapshot.resources = []
  const data = JSON.stringify(drawings)
  const resource = snapshot.resources.find((item: any) => item?.name === RESOURCE_DRAWING)
  if (resource) {
    resource.data = data
  } else {
    snapshot.resources.push({ name: RESOURCE_DRAWING, data })
  }
}

const isAjChart = (item: any) =>
  item?.drawingType === DRAWING_TYPE_DOM && item?.componentKey === AJ_CHART_COMPONENT_KEY

// ========== 浏览器导出：预览快照 → 可编码的快照 ==========

/**
 * 一个 AJ 图表转成通用图表描述，规则见文件注释的 1.2
 *
 * @return 通用图表描述；表达不了时返回原因
 */
const toNativeChart = (
  item: Record<string, any>,
  sheet: Record<string, any>,
  sheetId: string
): NativeSheetChart | string => {
  // 1. 类型、样式
  const options = item.data?.chartOptions
  if (!options || typeof options !== 'object') return '没有图表设置'
  const [, type = '', style = 'default'] = String(options.chartAllType || '').split('|')
  const chartType = CHART_TYPE_PAIRS.find(([aj]) => aj === `${type}|${style}`)?.[1]
  if (!chartType) return `「${chartTypeLabel(type, style)}」没有对应的 Excel 原生图表`
  if (options.rangeConfigCheck) return '按行取系列（转置）'
  const legend = options.defaultOption?.legend
  if (legend && legend.show === false) return '隐藏了图例'

  // 2. 数据区域：chartData 须正好是工作表里这块矩形（各列展开行数不同、按模板行配对时对不上）
  const range =
    Array.isArray(options.rangeArray) && options.rangeArray.length === 1
      ? options.rangeArray[0]
      : null
  const split = options.rangeSplitArray
  const chartData = options.chartData
  if (!range || !split?.content || !Array.isArray(chartData)) return '没有数据区域'
  const [r0, r1] = range.row ?? []
  const [c0, c1] = range.column ?? []
  if (![r0, r1, c0, c1].every(Number.isInteger)) return '没有数据区域'
  const cells = sheet.cellData ?? {}
  const cellAt = (r: number, c: number) => cells[r]?.[c]
  const mismatch = '数据区域各列展开的行数不同，图表数据不是工作表里的同一块单元格'
  if (chartData.length !== r1 - r0 + 1) return mismatch
  for (let i = 0; i < chartData.length; i++) {
    const line = chartData[i]
    if (!Array.isArray(line) || line.length !== c1 - c0 + 1) return mismatch
    for (let j = 0; j < line.length; j++) {
      const point = line[j]
      const value =
        point && typeof point === 'object' ? (isEmpty(point.v) ? point.m : point.v) : point
      if (!sameValue(value, cellText(cellAt(r0 + i, c0 + j)))) return mismatch
    }
  }

  // 3. 分类：须有标题列且只有一列；系列名：标题行至多一行，没有标题行时数值区域上方一格须为空（否则 Excel 会拿它当系列名）
  const content = split.content
  const coltitle = split.coltitle
  const rowtitle = split.rowtitle
  if (!coltitle) return '没有分类列（标题列）'
  if (coltitle.column[0] !== coltitle.column[1]) return '分类取了多列标题'
  if (rowtitle && rowtitle.row[0] !== rowtitle.row[1]) return '系列名取了多行标题'
  const rows: [number, number] = [r0 + content.row[0], r0 + content.row[1]]
  const columns: [number, number] = [c0 + content.column[0], c0 + content.column[1]]
  if (rows[0] > rows[1] || columns[0] > columns[1]) return '没有数值区域'
  // 饼图只画排在第一位的系列，其他图表的系列须是原顺序（{原系列下标: 显示位置}）
  const count = columns[1] - columns[0] + 1
  const order = options.chartDataSeriesOrder
  const positions = Array.from({ length: count }, (_, i) =>
    order && order.length === count && Number.isInteger(order[i]) ? order[i] : i
  )
  if (chartType === 'pie' || chartType === 'doughnut') {
    const first = columns[0] + Math.max(0, positions.indexOf(0))
    columns[0] = first
    columns[1] = first
  } else if (positions.some((position, i) => position !== i)) {
    return '调整过系列顺序'
  }
  const headerRow = rows[0] - 1
  for (let c = columns[0]; c <= columns[1]; c++) {
    if (!rowtitle && headerRow >= 0 && !isEmpty(cellText(cellAt(headerRow, c)))) {
      return '数值区域上方有内容但没有作为系列名'
    }
    if (rowtitle && cellAt(headerRow, c)?.p && isEmpty(cellAt(headerRow, c)?.v)) {
      return '系列名是富文本'
    }
    for (let r = rows[0]; r <= rows[1]; r++) {
      const value = cellAt(r, c)?.v
      if (!isEmpty(value) && (typeof value !== 'number' || !Number.isFinite(value))) {
        return '数值区域有不是数字的单元格'
      }
    }
  }
  const categoryColumn = c0 + coltitle.column[0]
  for (let r = rows[0]; r <= rows[1]; r++) {
    const cell = cellAt(r, categoryColumn)
    if (cell?.p && isEmpty(cell.v)) return '分类是富文本'
  }

  // 4. 位置、大小：锚点按通用编码器的同一口径换成像素，写出时还原成同一锚点
  const anchor = item.sheetTransform?.from ?? item.axisAlignSheetTransform?.from
  const transform = item.transform ?? {}
  const width = Number(transform.width)
  const height = Number(transform.height)
  if (!(width > 0) || !(height > 0)) return '没有位置或大小'
  const origin = anchor
    ? anchorToPx(sheet, anchor)
    : {
        x: Math.max(0, (Number(transform.left) || 0) - ROW_HEADER_WIDTH),
        y: Math.max(0, (Number(transform.top) || 0) - COLUMN_HEADER_HEIGHT)
      }
  const title = options.defaultOption?.title
  return {
    id: String(item.drawingId ?? options.chart_id ?? item.data?.chart_id ?? newChartId()),
    sheetId,
    title: title?.show && String(title.text ?? '').trim() ? String(title.text) : '',
    chartType,
    categoryRange: formatRange({ row: rows, column: [categoryColumn, categoryColumn] }),
    valueRange: formatRange({ row: rows, column: columns }),
    left: origin.x,
    top: origin.y,
    width,
    height,
    // AJ 的图表数据含隐藏行，同预览；锚点同服务端导出，随单元格移动、缩放
    plotVisibleOnly: false,
    anchorType: 'twoCell'
  }
}

/**
 * 预览快照转成通用编码器能原样编码的快照（在副本上改），规则见文件注释的 1：公式写回 f、值留作缓存；
 * AjExcelChart 浮动图表转成 __templateMetadata.charts 的通用描述，并从绘图资源里去掉。有图表表达不了时抛错，列出各图表的原因
 */
export const toEncodableSnapshot = (preview: Record<string, any>): Record<string, any> => {
  const snapshot = clone(preview)
  // 1. 公式：custom.ajFormula 写回 f；布尔结果按布尔缓存（预览里是 1、0）
  for (const sheet of Object.values<Record<string, any>>(snapshot.sheets ?? {})) {
    for (const row of Object.values<Record<string, any>>(sheet?.cellData ?? {})) {
      for (const cell of Object.values<Record<string, any>>(row ?? {})) {
        const formula = cell?.custom?.[PREVIEW_FORMULA_KEY]
        if (typeof formula !== 'string' || !formula.trim()) continue
        cell.f = formula.trim().startsWith('=') ? formula.trim() : '=' + formula.trim()
        if (cell.t === CELL_TYPE_BOOLEAN && typeof cell.v === 'number') cell.v = cell.v !== 0
        delete cell.custom[PREVIEW_FORMULA_KEY]
        if (Object.keys(cell.custom).length === 0) delete cell.custom
      }
    }
  }
  // 2. 图表：逐个转换，转不了的记下原因；转过的从绘图资源里去掉（编码器只认通用描述）
  const charts: NativeSheetChart[] = []
  const problems: string[] = []
  const drawings = readDrawings(snapshot)
  for (const [sheetId, sheetDrawings] of Object.entries<Record<string, any>>(drawings ?? {})) {
    const data = sheetDrawings?.data
    if (!data || typeof data !== 'object') continue
    const sheet = snapshot.sheets?.[sheetId]
    for (const [id, item] of Object.entries<Record<string, any>>(data)) {
      if (!isAjChart(item)) continue
      const result = sheet ? toNativeChart(item, sheet, sheetId) : '所在的工作表不存在'
      if (typeof result === 'string') {
        // 图表的称呼：有显示的标题用标题，否则用左上角所在的单元格
        const title = item.data?.chartOptions?.defaultOption?.title
        const from = item.sheetTransform?.from ?? item.axisAlignSheetTransform?.from
        const name =
          title?.show && title.text
            ? `「${title.text}」`
            : from
              ? `（${rangeText({ row: [from.row, from.row], column: [from.column, from.column] })} 处）`
              : ''
        problems.push(`工作表「${sheet?.name || sheetId}」的图表${name}${result}`)
        continue
      }
      charts.push(result)
      delete data[id]
      if (Array.isArray(sheetDrawings.order)) {
        sheetDrawings.order = sheetDrawings.order.filter((drawingId: string) => drawingId !== id)
      }
    }
  }
  if (problems.length) {
    throw new Error(`以下图表不能在浏览器端原样导出为 Excel 原生图表：${problems.join('；')}`)
  }
  if (drawings) writeDrawings(snapshot, drawings)
  // 预览快照不带组件模板数据；导出的图表只取上面转换的，与屏幕上的一致
  snapshot.__templateMetadata = { charts }
  return snapshot
}

// ========== 浏览器导入：通用图表描述 → AJ 图表 ==========

/**
 * 一个通用图表描述转成 AJ 图表的绘图项，规则见文件注释的 2
 *
 * @return 绘图项；转不了时返回原因
 */
const toAjChartDrawing = (
  snapshot: Record<string, any>,
  chart: NativeSheetChart
): { sheetId: string; drawing: Record<string, any> } | string => {
  // 1. 类型与工作表
  const ajType = CHART_TYPE_PAIRS.find(([, native]) => native === chart.chartType)?.[0]
  if (!ajType) return `类型 ${chart.chartType || '未知'} 没有对应的 AJ 图表`
  if (chart.isChartSheet) return '是独立的图表工作表'
  if (chart.yAxisScale === 'log') return '用了对数坐标轴'
  if ((chart.trendline && chart.trendline !== 'none') || chart.errorBars?.length || chart.threeD) {
    return '带趋势线、误差线或三维效果'
  }
  const sheetId = String(chart.sheetId ?? '')
  const sheet = snapshot.sheets?.[sheetId]
  if (!sheet) return '所在的工作表不存在'
  // 2. 区域：同一工作表；分类一列、与数值同行、紧挨在数值左侧
  const category = parseRangeRef(chart.categoryRange)
  const value = parseRangeRef(chart.valueRange)
  if (!category || !value) return '数据区域不是一块单元格区域'
  const sourceName = chart.sourceSheetId ? snapshot.sheets?.[chart.sourceSheetId]?.name : sheet.name
  if (
    sourceName !== sheet.name ||
    [category.sheetName, value.sheetName].some((name) => name !== undefined && name !== sheet.name)
  ) {
    return '数据在其他工作表（AJ 图表只取所在工作表的数据）'
  }
  const rows = value.range.row
  if (
    category.range.column[0] !== category.range.column[1] ||
    category.range.row[0] !== rows[0] ||
    category.range.row[1] !== rows[1] ||
    category.range.column[0] !== value.range.column[0] - 1
  ) {
    return '分类不是紧挨在数值左侧、行数相同的一列'
  }
  // 3. 系列名：数值区域上方一行有内容时作为标题行（通用描述的系列名就取这一格）
  const cells = sheet.cellData ?? {}
  const headerRow = rows[0] - 1
  let hasHeader = false
  for (let c = value.range.column[0]; headerRow >= 0 && c <= value.range.column[1]; c++) {
    hasHeader ||= !isEmpty(cellText(cells[headerRow]?.[c]))
  }
  const range: CellRange = {
    row: [hasHeader ? headerRow : rows[0], rows[1]],
    column: [category.range.column[0], value.range.column[1]]
  }
  const chartData: { v: any; m: string }[][] = []
  for (let r = range.row[0]; r <= range.row[1]; r++) {
    const line: { v: any; m: string }[] = []
    for (let c = range.column[0]; c <= range.column[1]; c++) {
      const text = cellText(cells[r]?.[c])
      line.push({ v: text, m: isEmpty(text) ? '' : String(text) })
    }
    chartData.push(line)
  }
  // 4. 图表设置：同「插入图表」，标题行列按上面的区域固定，不按内容识别
  const id = newChartId()
  let chartOptions = createChartOptions(
    id,
    `echarts|${ajType}`,
    chartData,
    [range],
    rangeText(range)
  )
  chartOptions.rangeRowCheck = { exits: hasHeader, range: [0, 0] }
  chartOptions.rangeColCheck = { exits: true, range: [0, 0] }
  chartOptions = refreshChartOptions(chartOptions)
  if (chart.title) {
    chartOptions.defaultOption.title = {
      ...chartOptions.defaultOption.title,
      show: true,
      text: chart.title
    }
  }
  // 5. 位置：编解码按 rowData、columnData（不含缺省行高列宽）换算的像素，按同一口径还原锚点
  const geometry = { rowData: sheet.rowData, columnData: sheet.columnData }
  const left = Math.max(0, Number(chart.left) || 0)
  const top = Math.max(0, Number(chart.top) || 0)
  const width = Math.max(1, Number(chart.width) || 480)
  const height = Math.max(1, Number(chart.height) || 288)
  const anchor = {
    from: pxToAnchor(geometry, left, top),
    to: pxToAnchor(geometry, left + width, top + height)
  }
  return {
    sheetId,
    drawing: {
      unitId: snapshot.id,
      subUnitId: sheetId,
      drawingId: id,
      drawingType: DRAWING_TYPE_DOM,
      componentKey: AJ_CHART_COMPONENT_KEY,
      allowTransform: true,
      transform: { left: left + ROW_HEADER_WIDTH, top: top + COLUMN_HEADER_HEIGHT, width, height },
      sheetTransform: anchor,
      axisAlignSheetTransform: clone(anchor),
      data: { chart_id: id, sheetIndex: sheetId, needRangeShow: false, chartOptions }
    }
  }
}

/**
 * 把编解码还原的通用图表描述转成 AJ 图表，写进快照的绘图资源（就地修改），规则见文件注释的 2
 *
 * @return 没有导入的图表及原因
 */
export const fromNativeCharts = (
  snapshot: Record<string, any>,
  charts: NativeSheetChart[]
): string[] => {
  const problems: string[] = []
  if (!charts.length) return problems
  const drawings = readDrawings(snapshot) ?? {}
  let added = 0
  charts.forEach((chart, index) => {
    const result = toAjChartDrawing(snapshot, chart)
    if (typeof result === 'string') {
      const sheetName = snapshot.sheets?.[chart.sheetId ?? '']?.name || chart.sheetId || ''
      const name = chart.title ? `「${chart.title}」` : `（第 ${index + 1} 个）`
      problems.push(`工作表「${sheetName}」的图表${name}${result}`)
      return
    }
    const sheetDrawings = (drawings[result.sheetId] ??= { data: {}, order: [] })
    sheetDrawings.data ??= {}
    sheetDrawings.order ??= Object.keys(sheetDrawings.data)
    sheetDrawings.data[result.drawing.drawingId] = result.drawing
    sheetDrawings.order.push(result.drawing.drawingId)
    added++
  })
  if (added) writeDrawings(snapshot, drawings)
  return problems
}
