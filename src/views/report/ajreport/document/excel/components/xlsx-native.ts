/**
 * AJ Excel 快照与资源包通用 XLSX 编解码（io.encodeXlsxWithReport、decodeXlsx）之间的公式、图表转换；纯函数，不碰表格引擎、不请求后台，用法见 xlsxIo.ts。
 *
 * 通用编解码认两样：单元格的 f（写成 <f> 与缓存值 <v>）；快照顶层 __templateMetadata.charts 里的通用图表描述（同 yudao-univer 的
 * ISheetFloatingChart：分类区域、数值区域，可带逐个系列的 series（系列名、分类、数值引用，可跨工作表），平滑、图例显隐与位置），
 * 其中柱形、条形、折线（含平滑）、饼、圆环图读写成原生图表。
 * 1. 浏览器导出（toEncodableSnapshot）：只用查看器这一版预览快照（后台、匿名分享各自按同一权限展开、重算好的），不重新取数、不带模板：
 *    1.1 公式：预览的公式格值是服务端 POI 重算的结果，展开后改写过引用的公式在 custom.ajFormula（后端 AjUniverSnapshotWriter），
 *        写回 f，值留作缓存，同服务端导出的 xlsx；
 *    1.2 图表：AjExcelChart 浮动图表带重算后的 chartData 与区域划分（后端 AjExcelChartUtil#refreshCharts），按服务端导出 xlsx 的口径
 *        （AjExcelChartUtil#writeChart：不转置时每个内容列一个系列，系列名取标题行、分类取标题列）转成通用图表描述，引用工作表里同一块单元格；
 *        显式系列（seriesRefs，见 1.3）逐个写成 series，引用后端展开时改写过的区域。平滑、图例显隐与五个位置按 LEGEND_POSITIONS 写出，
 *        其他图例位置不写（Excel 缺省右侧）。通用描述表达不了的（转置、矩形区域调过系列顺序、多行列标题、没有分类列、数值区有文本、
 *        各列展开行数不同、数据标签等样式）及 chartData 与引用的单元格对不上的，逐个列出原因，整次导出失败，不静默丢弃、不写过期数据
 *    1.3 显式系列 chartOptions.seriesRefs：{categoryRef, series: [{nameRef | name, valueRef}]}，引用带工作表名（同 Excel 图表的系列公式），
 *        chartData 由引用合成（第 0 行系列名、第 0 列分类，见 readSeriesChartData），后端展开按公式引用的规则改写、预览按它重取（AjExcelChartUtil）
 * 2. 浏览器导入（fromNativeCharts）：编解码还原的通用图表描述转成 AjExcelChart（同设计器「插入图表」的图表设置）：
 *    数据是图表所在工作表里「左侧一列分类、紧挨着的若干列数值、上方可有一行系列名」的矩形时用数据区域（rangeArray，同旧图表）；
 *    跨工作表、跨多个工作表、不相邻的列、字面系列名等写成显式系列（1.3）；转不了的逐个列出原因，作为未导入项。
 *    AJ 图表没有系列颜色、数据标记点（marker）的设置，这两项不导入，按 AJ 的缺省样式显示（Excel 折线图常见的「无标记点」也是如此），
 *    不作为未导入的原因；各系列平滑不同的整张不导入（AJ 只有整张图的平滑折线）
 */
import {
  AJ_EXCEL_CHART_TYPES,
  createChartOptions,
  newChartId,
  rangeText,
  refreshChartOptions
} from './excel-chart'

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
const PREVIEW_FORMULA_KEY = 'ajFormula' // 预览公式的键，同后端 AjUniverSnapshotUtil#KEY_PREVIEW_FORMULA
const CELL_TYPE_BOOLEAN = 3 // 布尔值的单元格类型，同 Univer 的 CellValueType.BOOLEAN
/** 绘图项缓存位置里的行号栏宽、列标栏高（像素），同后端 AjUniverSnapshotWriter#headerSize 的缺省值；Univer 载入时按锚点重新摆放 */
const ROW_HEADER_WIDTH = 46
const COLUMN_HEADER_HEIGHT = 20
/** 通用编解码换算像素位置时的缺省列宽、行高，同 yudao-univer 的 xlsx-chart-ooxml */
const CODEC_COLUMN_WIDTH = 88
const CODEC_ROW_HEIGHT = 24

/**
 * AJ 图表的「类型|样式」与通用图表类型：只列两边都能原样表达的（数据标签、面积、分离型饼图，通用描述里没有）；
 * 平滑折线是 line 加 smooth，导入时先按 line|default 找到，再按 smooth 换成 line|smooth
 */
const CHART_TYPE_PAIRS: [string, string][] = [
  ['column|default', 'column'],
  ['column|stack', 'columnStacked'],
  ['bar|default', 'bar'],
  ['bar|stack', 'barStacked'],
  ['line|default', 'line'],
  ['line|smooth', 'line'],
  ['pie|default', 'pie'],
  ['pie|ring', 'doughnut']
]

/**
 * AJ 图例位置（defaultOption.legend.position.value、direction）与通用描述的 legendPosition（Excel 的 t、b、l、r、tr），一一对应；
 * 其他 AJ 位置导出时不写（Excel 缺省右侧，同旧行为），导入时没有位置按 Excel 缺省的右侧
 */
const LEGEND_POSITIONS: { aj: string; direction: 'horizontal' | 'vertical'; native: string }[] = [
  { aj: 'center-top', direction: 'horizontal', native: 'top' },
  { aj: 'center-bottom', direction: 'horizontal', native: 'bottom' },
  { aj: 'left-middle', direction: 'vertical', native: 'left' },
  { aj: 'right-middle', direction: 'vertical', native: 'right' },
  { aj: 'right-top', direction: 'vertical', native: 'topRight' }
]

interface CellRange {
  row: [number, number]
  column: [number, number]
}

/** 显式系列（文件注释的 1.3）：引用带工作表名，绝对引用，如 '销售数据'!$B$2:$B$4 */
export interface AjChartSeriesRefs {
  categoryRef: string
  series: { nameRef?: string; name?: string; valueRef: string }[]
}

/** 解析后的引用：工作表名、区域 */
interface SheetRange {
  sheetName: string
  range: CellRange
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
  if (!cell) {
    return undefined
  }
  if (!isEmpty(cell.v)) {
    return cell.v
  }
  const stream = cell.p?.body?.dataStream
  return typeof stream === 'string' ? stream.replace(/\r?\n$/, '').replace(/\r/g, '\n') : cell.v
}

/** 两个单元格值是否相同：数字按数值比，其余按文字比（换行统一成 \n），都为空也算相同 */
const sameValue = (a: any, b: any) => {
  if (isEmpty(a) || isEmpty(b)) {
    return isEmpty(a) && isEmpty(b)
  }
  if (typeof a === 'number' || typeof b === 'number') {
    return Number(a) === Number(b)
  }
  const text = (value: any) => String(value).replace(/\r\n?/g, '\n')
  return text(a) === text(b)
}

/** 行高（列宽）：隐藏的为 0，没有设置时用缺省值；通用编解码换算锚点用同一口径 */
const axisSize = (geometry: SheetGeometry, index: number, isRow: boolean) => {
  const item = (isRow ? geometry.rowData : geometry.columnData)?.[index]
  if (item?.hd === 1) {
    return 0
  }
  const size = isRow ? item?.h : item?.w
  if (typeof size === 'number') {
    return size
  }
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
  return {
    x,
    y
  }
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
  return {
    column,
    columnOffset,
    row,
    rowOffset
  }
}

/** 列号转字母：0 → A */
const columnLetters = (column: number) =>
  rangeText({ row: [0, 0], column: [column, column] }).replace(/\d+$/, '')

/** 字母转列号：A → 0 */
const columnIndex = (letters: string) =>
  letters.split('').reduce((sum, char) => sum * 26 + char.charCodeAt(0) - 64, 0) - 1

const MAX_ROWS = 1_048_576 // xlsx 的最大行数、列数（1,048,576 行、16,384 列 XFD）
const MAX_COLUMNS = 16_384

/** 解析 'Sheet 1'!$A$2:$A$9、Sheet1!B2、B2:C9（只认一块区域）；解析不了、超出 xlsx 的行列范围时返回 null */
const parseRangeRef = (
  ref: string | undefined
): { sheetName?: string; range: CellRange } | null => {
  const matched = String(ref ?? '')
    .trim()
    .match(/^(?:(?:'((?:[^']|'')+)'|([^'!]+))!)?\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/i)
  if (!matched) {
    return null
  }
  const sheetName = matched[1] !== undefined ? matched[1].replace(/''/g, "'") : matched[2]
  const rows = [Number(matched[4]) - 1, Number(matched[6] ?? matched[4]) - 1]
  const columns = [
    columnIndex(matched[3].toUpperCase()),
    columnIndex((matched[5] ?? matched[3]).toUpperCase())
  ]
  if (rows.some((n) => n < 0 || n >= MAX_ROWS) || columns.some((n) => n < 0 || n >= MAX_COLUMNS)) {
    return null
  }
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

/**
 * 带工作表名的绝对引用：'销售数据'!$B$2:$B$4；一格时为 '销售数据'!$B$1。工作表名总加引号（编解码、后端 POI 都认）
 *
 * @param area 一格时也写成区域（'销售数据'!$B$2:$B$2）：分类、数值是一段数据，后端展开时按区域延伸，不当作单格引用（只取展开的第一行）
 */
const formatSheetRef = ({ sheetName, range }: SheetRange, area = false) => {
  const cell = (row: number, column: number) => `$${columnLetters(column)}$${row + 1}`
  const single = range.row[0] === range.row[1] && range.column[0] === range.column[1]
  return (
    `'${sheetName.replace(/'/g, "''")}'!${cell(range.row[0], range.column[0])}` +
    (single && !area ? '' : `:${cell(range.row[1], range.column[1])}`)
  )
}

/** 按名称找工作表（不区分大小写，同 Excel）；同名时取第一个 */
const findSheet = (snapshot: Record<string, any>, name: string): Record<string, any> | null => {
  const lower = name.toLowerCase()
  for (const sheetId of snapshot.sheetOrder ?? Object.keys(snapshot.sheets ?? {})) {
    const sheet = snapshot.sheets?.[sheetId]
    if (sheet && String(sheet.name ?? '').toLowerCase() === lower) {
      return sheet
    }
  }
  return null
}

/** 区域是一行或一列 */
const isLine = (range: CellRange) =>
  range.row[0] === range.row[1] || range.column[0] === range.column[1]

/**
 * 按引用读一行或一列单元格的文字（同 cellText），按行（一列时）或列（一行时）的顺序；
 * 截到工作表的行数、列数（rowCount、columnCount），同后端 AjExcelChartUtil 按工作表的有效范围截取
 *
 * @return 各格的值；引用解析不了、工作表不存在、不是一行或一列时返回原因
 */
const readLine = (snapshot: Record<string, any>, ref: string | undefined): any[] | string => {
  const parsed = parseRangeRef(ref)
  if (!parsed || parsed.sheetName === undefined) {
    return `引用 ${ref || '（空）'} 不是带工作表名的单元格区域`
  }
  const sheet = findSheet(snapshot, parsed.sheetName)
  if (!sheet) {
    return `引用的工作表「${parsed.sheetName}」不存在`
  }
  const { row, column } = parsed.range
  if (!isLine(parsed.range)) {
    return `引用 ${ref} 不是一行或一列`
  }
  const limit = (count: any, last: number) =>
    Number(count) > 0 ? Math.min(last, Number(count) - 1) : last
  const cells = sheet.cellData ?? {}
  const values: any[] = []
  for (let r = row[0]; r <= limit(sheet.rowCount, row[1]); r++) {
    for (let c = column[0]; c <= limit(sheet.columnCount, column[1]); c++) {
      values.push(cellText(cells[r]?.[c]))
    }
  }
  return values
}

/** 显式系列是否结构完整：有分类引用、至少一个系列，每个系列有数值引用 */
const isSeriesRefs = (refs: any): refs is AjChartSeriesRefs =>
  !!refs &&
  typeof refs === 'object' &&
  typeof refs.categoryRef === 'string' &&
  Array.isArray(refs.series) &&
  refs.series.length > 0 &&
  refs.series.every((item: any) => item && typeof item.valueRef === 'string')

/**
 * 按显式系列的引用从快照的单元格合成 chartData（文件注释的 1.3）：第 0 行为 [空, 各系列名]，之后每行为 [分类, 各系列的值]，
 * 行数取分类与各系列中最长的，短的补空，末尾分类、各值都为空的行去掉（中间的空位保留：引用超出工作表行列数的部分都是空的，
 * 前端按 rowCount、后端按有效范围截取后结果相同）；系列名取 nameRef 的单元格，没有时用字面的 name，都没有时为「系列N」（同 Excel）。
 * 设计器保存前、浏览器导入与导出共用，同后端 AjExcelChartUtil 预览时按改写后的引用重取的口径
 *
 * @return chartData；引用解析不了、工作表不存在时返回原因
 */
export const readSeriesChartData = (
  snapshot: Record<string, any>,
  refs: AjChartSeriesRefs
): { v: any; m: string }[][] | string => {
  if (!isSeriesRefs(refs)) {
    return '显式系列不完整'
  }
  const point = (value: any) => ({ v: value, m: isEmpty(value) ? '' : String(value) })
  const category = readLine(snapshot, refs.categoryRef)
  if (typeof category === 'string') {
    return category
  }
  const names: any[] = []
  const values: any[][] = []
  for (let i = 0; i < refs.series.length; i++) {
    const item = refs.series[i]
    const line = readLine(snapshot, item.valueRef)
    if (typeof line === 'string') {
      return line
    }
    values.push(line)
    if (item.nameRef) {
      const name = readLine(snapshot, item.nameRef)
      if (typeof name === 'string') {
        return name
      }
      names.push(name[0])
    } else {
      names.push(isEmpty(item.name) ? `系列${i + 1}` : item.name)
    }
  }
  let rows = Math.max(category.length, ...values.map((line) => line.length))
  while (rows > 0 && [category, ...values].every((line) => isEmpty(line[rows - 1]))) rows--
  const chartData = [[point(''), ...names.map(point)]]
  for (let k = 0; k < rows; k++) {
    chartData.push([point(category[k]), ...values.map((line) => point(line[k]))])
  }
  return chartData
}

/**
 * 显式系列的引用失效时清空 chartData：第 0 行的系列名保留，其余各格为空（行列数不变），不再显示、保存旧的数据；
 * 同后端 AjExcelChartUtil 预览时引用失效的处理
 */
export const blankChartData = (chartData: any[][]): any[][] =>
  chartData.map((line, i) =>
    i === 0 || !Array.isArray(line) ? line : line.map(() => ({ v: null, m: '' }))
  )

/** chartData 里一格的值：对象取 v，v 为空时取 m */
const pointValue = (point: any) =>
  point && typeof point === 'object' ? (isEmpty(point.v) ? point.m : point.v) : point

/** AJ 图表的平滑、图例 → 通用描述的 smooth、showLegend、legendPosition（见 LEGEND_POSITIONS） */
const toNativeLooks = (options: Record<string, any>, style: string, chartType: string) => {
  const looks: Partial<NativeSheetChart> = {}
  if (chartType === 'line' && style === 'smooth') {
    looks.smooth = true
  }
  const legend = options.defaultOption?.legend
  if (legend?.show === false) {
    looks.showLegend = false
  } else {
    const found = LEGEND_POSITIONS.find((item) => item.aj === legend?.position?.value)
    if (found) {
      looks.legendPosition = found.native
    }
  }
  return looks
}

/** 通用描述的图例 → AJ 图例的显隐、位置与方向（没有位置按 Excel 缺省的右侧；不认识的位置不改） */
const applyNativeLegend = (options: Record<string, any>, chart: NativeSheetChart) => {
  const legend = (options.defaultOption.legend ??= {})
  if (chart.showLegend === false) {
    legend.show = false
    return
  }
  legend.show = true
  const found = LEGEND_POSITIONS.find((item) => item.native === (chart.legendPosition ?? 'right'))
  if (found) {
    legend.position = { ...legend.position, value: found.aj, direction: found.direction }
  }
}

/** AJ 图表类型、样式的显示名，如「平滑折线图」；不认识时原样返回 */
const chartTypeLabel = (type: string, style: string) => {
  const group = AJ_EXCEL_CHART_TYPES.find((item) => item.type === type)
  const found = group?.styles.find((item) => item.style === style)
  return found?.name ?? (type ? `${type}|${style}` : '未设置')
}

/** 读绘图资源 { 工作表编号: { data: { 绘图编号: 绘图项 }, order: [绘图编号] } }；没有或解析失败时为 null */
const readDrawings = (snapshot: Record<string, any>): Record<string, any> | null => {
  const resource = (snapshot.resources ?? []).find((item: any) => item?.name === RESOURCE_DRAWING)
  if (!resource?.data) {
    return null
  }
  try {
    const drawings = JSON.parse(resource.data)
    return drawings && typeof drawings === 'object' ? drawings : null
  } catch {
    return null
  }
}

/** 写回绘图资源：没有时新增 */
const writeDrawings = (snapshot: Record<string, any>, drawings: Record<string, any>) => {
  if (!Array.isArray(snapshot.resources)) {
    snapshot.resources = []
  }
  const data = JSON.stringify(drawings)
  const resource = snapshot.resources.find((item: any) => item?.name === RESOURCE_DRAWING)
  if (resource) {
    resource.data = data
  } else {
    snapshot.resources.push({ name: RESOURCE_DRAWING, data })
  }
}

/** 是否 AJ 图表的绘图对象 */
const isAjChart = (item: any) =>
  item?.drawingType === DRAWING_TYPE_DOM && item?.componentKey === AJ_CHART_COMPONENT_KEY

// ========== 浏览器导出：预览快照 → 可编码的快照 ==========

/**
 * 图表的位置、大小：锚点按通用编码器的同一口径换成像素，写出时还原成同一锚点
 *
 * @return 工作表内容区的像素位置与大小；没有大小时返回原因
 */
const nativePlacement = (
  item: Record<string, any>,
  sheet: Record<string, any>
): { left: number; top: number; width: number; height: number } | string => {
  const anchor = item.sheetTransform?.from ?? item.axisAlignSheetTransform?.from
  const transform = item.transform ?? {}
  const width = Number(transform.width)
  const height = Number(transform.height)
  if (!(width > 0) || !(height > 0)) {
    return '没有位置或大小'
  }
  const origin = anchor
    ? anchorToPx(sheet, anchor)
    : {
        x: Math.max(0, (Number(transform.left) || 0) - ROW_HEADER_WIDTH),
        y: Math.max(0, (Number(transform.top) || 0) - COLUMN_HEADER_HEIGHT)
      }
  return {
    left: origin.x,
    top: origin.y,
    width,
    height
  }
}

/**
 * 显式系列（文件注释的 1.3）转成通用描述的 series：引用取预览快照里后端展开时改写过的区域，先按它从单元格重取一遍，
 * 与 chartData 对不上时报错（不写过期数据）；系列按显示顺序写出，饼图只写排在第一位的
 *
 * @return 分类、数值区域与各系列；表达不了时返回原因
 */
const toNativeSeries = (
  options: Record<string, any>,
  snapshot: Record<string, any>,
  pie: boolean
): Pick<NativeSheetChart, 'categoryRange' | 'valueRange' | 'series'> | string => {
  // 1. 引用的单元格须与 chartData 一致
  const refs = options.seriesRefs
  const expected = readSeriesChartData(snapshot, refs)
  if (typeof expected === 'string') {
    return expected
  }
  const chartData = options.chartData
  const mismatch = '图表数据与系列引用的单元格不一致'
  if (!Array.isArray(chartData) || chartData.length !== expected.length) {
    return mismatch
  }
  for (let i = 0; i < expected.length; i++) {
    const line = chartData[i]
    if (!Array.isArray(line) || line.length !== expected[i].length) {
      return mismatch
    }
    for (let j = 0; j < line.length; j++) {
      if (!sameValue(pointValue(line[j]), pointValue(expected[i][j]))) {
        return mismatch
      }
    }
  }
  // 2. 数值须是数字
  for (let i = 1; i < expected.length; i++) {
    for (let j = 1; j < expected[i].length; j++) {
      const value = expected[i][j].v
      if (!isEmpty(value) && (typeof value !== 'number' || !Number.isFinite(value))) {
        return '数值区域有不是数字的单元格'
      }
    }
  }
  // 3. 引用统一成带引号的绝对引用（分类、数值一格时也写成区域）；按显示顺序（{原系列下标: 显示位置}）排列。
  //    没有系列名的只写 nameRef: null，不把显示用的「系列N」写成真的标题（Excel 打开时同样显示缺省的「系列N」）
  const normalize = (ref: string, area: boolean) => {
    const parsed = parseRangeRef(ref)!
    return formatSheetRef({ sheetName: parsed.sheetName!, range: parsed.range }, area)
  }
  const categoryRange = normalize(refs.categoryRef, true)
  const count = refs.series.length
  const order = options.chartDataSeriesOrder
  const series: NonNullable<NativeSheetChart['series']> = []
  refs.series.forEach((item: AjChartSeriesRefs['series'][number], i: number) => {
    const position = order && order.length === count && Number.isInteger(order[i]) ? order[i] : i
    series[position] = {
      ...(item.nameRef
        ? { nameRef: normalize(item.nameRef, false) }
        : isEmpty(item.name)
          ? { nameRef: null }
          : { nameRef: null, name: String(item.name) }),
      categoryRange,
      valueRange: normalize(item.valueRef, true)
    }
  })
  const written = (pie ? series.slice(0, 1) : series).filter(Boolean)
  if (written.length !== (pie ? 1 : count)) {
    return '系列顺序不完整'
  }
  return {
    categoryRange,
    valueRange: written[0].valueRange,
    series: written
  }
}

/**
 * 一个 AJ 图表转成通用图表描述，规则见文件注释的 1.2
 *
 * @return 通用图表描述；表达不了时返回原因
 */
const toNativeChart = (
  item: Record<string, any>,
  sheet: Record<string, any>,
  sheetId: string,
  snapshot: Record<string, any>
): NativeSheetChart | string => {
  // 1. 类型、样式、图例
  const options = item.data?.chartOptions
  if (!options || typeof options !== 'object') {
    return '没有图表设置'
  }
  const [, type = '', style = 'default'] = String(options.chartAllType || '').split('|')
  const chartType = CHART_TYPE_PAIRS.find(([aj]) => aj === `${type}|${style}`)?.[1]
  if (!chartType) {
    return `「${chartTypeLabel(type, style)}」没有对应的 Excel 原生图表`
  }
  if (options.rangeConfigCheck) {
    return '按行取系列（转置）'
  }
  const title = options.defaultOption?.title
  const common = {
    id: String(item.drawingId ?? options.chart_id ?? item.data?.chart_id ?? newChartId()),
    sheetId,
    title: title?.show && String(title.text ?? '').trim() ? String(title.text) : '',
    chartType,
    ...toNativeLooks(options, style, type),
    // AJ 的图表数据含隐藏行，同预览；锚点同服务端导出，随单元格移动、缩放
    plotVisibleOnly: false,
    anchorType: 'twoCell' as const
  }

  // 2. 显式系列：逐个写成 series
  if (options.seriesRefs) {
    const placement = nativePlacement(item, sheet)
    if (typeof placement === 'string') {
      return placement
    }
    const series = toNativeSeries(
      options,
      snapshot,
      chartType === 'pie' || chartType === 'doughnut'
    )
    if (typeof series === 'string') {
      return series
    }
    return {
      ...common,
      ...series,
      ...placement
    }
  }

  // 3. 数据区域：chartData 须正好是工作表里这块矩形（各列展开行数不同、按模板行配对时对不上）
  const range =
    Array.isArray(options.rangeArray) && options.rangeArray.length === 1
      ? options.rangeArray[0]
      : null
  const split = options.rangeSplitArray
  const chartData = options.chartData
  if (!range || !split?.content || !Array.isArray(chartData)) {
    return '没有数据区域'
  }
  const [r0, r1] = range.row ?? []
  const [c0, c1] = range.column ?? []
  if (![r0, r1, c0, c1].every(Number.isInteger)) {
    return '没有数据区域'
  }
  const cells = sheet.cellData ?? {}
  const cellAt = (r: number, c: number) => cells[r]?.[c]
  const mismatch = '数据区域各列展开的行数不同，图表数据不是工作表里的同一块单元格'
  if (chartData.length !== r1 - r0 + 1) {
    return mismatch
  }
  for (let i = 0; i < chartData.length; i++) {
    const line = chartData[i]
    if (!Array.isArray(line) || line.length !== c1 - c0 + 1) {
      return mismatch
    }
    for (let j = 0; j < line.length; j++) {
      const point = line[j]
      const value =
        point && typeof point === 'object' ? (isEmpty(point.v) ? point.m : point.v) : point
      if (!sameValue(value, cellText(cellAt(r0 + i, c0 + j)))) {
        return mismatch
      }
    }
  }

  // 4. 分类：须有标题列且只有一列；系列名：标题行至多一行，没有标题行时数值区域上方一格须为空（否则 Excel 会拿它当系列名）
  const content = split.content
  const coltitle = split.coltitle
  const rowtitle = split.rowtitle
  if (!coltitle) {
    return '没有分类列（标题列）'
  }
  if (coltitle.column[0] !== coltitle.column[1]) {
    return '分类取了多列标题'
  }
  if (rowtitle && rowtitle.row[0] !== rowtitle.row[1]) {
    return '系列名取了多行标题'
  }
  const rows: [number, number] = [r0 + content.row[0], r0 + content.row[1]]
  const columns: [number, number] = [c0 + content.column[0], c0 + content.column[1]]
  if (rows[0] > rows[1] || columns[0] > columns[1]) {
    return '没有数值区域'
  }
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
    if (cell?.p && isEmpty(cell.v)) {
      return '分类是富文本'
    }
  }

  // 5. 位置、大小
  const placement = nativePlacement(item, sheet)
  if (typeof placement === 'string') {
    return placement
  }
  return {
    ...common,
    categoryRange: formatRange({ row: rows, column: [categoryColumn, categoryColumn] }),
    valueRange: formatRange({ row: rows, column: columns }),
    ...placement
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
        if (typeof formula !== 'string' || !formula.trim()) {
          continue
        }
        cell.f = formula.trim().startsWith('=') ? formula.trim() : '=' + formula.trim()
        if (cell.t === CELL_TYPE_BOOLEAN && typeof cell.v === 'number') {
          cell.v = cell.v !== 0
        }
        delete cell.custom[PREVIEW_FORMULA_KEY]
        if (Object.keys(cell.custom).length === 0) {
          delete cell.custom
        }
      }
    }
  }
  // 2. 图表：逐个转换，转不了的记下原因；转过的从绘图资源里去掉（编码器只认通用描述）
  const charts: NativeSheetChart[] = []
  const problems: string[] = []
  const drawings = readDrawings(snapshot)
  for (const [sheetId, sheetDrawings] of Object.entries<Record<string, any>>(drawings ?? {})) {
    const data = sheetDrawings?.data
    if (!data || typeof data !== 'object') {
      continue
    }
    const sheet = snapshot.sheets?.[sheetId]
    for (const [id, item] of Object.entries<Record<string, any>>(data)) {
      if (!isAjChart(item)) {
        continue
      }
      const result = sheet ? toNativeChart(item, sheet, sheetId, snapshot) : '所在的工作表不存在'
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
  if (drawings) {
    writeDrawings(snapshot, drawings)
  }
  // 预览快照不带组件模板数据；导出的图表只取上面转换的，与屏幕上的一致
  snapshot.__templateMetadata = { charts }
  return snapshot
}

// ========== 浏览器导入：通用图表描述 → AJ 图表 ==========

/** 原生图表的一个系列（解析后的引用）：系列名引用或字面名、分类、数值 */
interface NativeSeries {
  nameRef: SheetRange | null
  name?: string
  category: SheetRange | null
  value: SheetRange
}

/** 工作表名是否相同（不区分大小写，同 findSheet） */
const sameSheet = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/**
 * 原生图表的各个系列：有 series 时逐个取（没写分类的用图表的分类）；没有时数值区域每列（seriesOrientation 为 rows 时每行）一个，
 * 数值区域上方一行（左侧一列）有内容且没有关掉 hasSeriesHeader 时，系列名取那一格，同旧的导入。引用不带工作表名时
 * 取 sourceSheetId 的工作表，没有时取图表所在的工作表
 *
 * @return 各系列；引用解析不了时返回原因
 */
const nativeSeries = (
  snapshot: Record<string, any>,
  chart: NativeSheetChart,
  sheet: Record<string, any>
): NativeSeries[] | string => {
  const defaultName = chart.sourceSheetId
    ? snapshot.sheets?.[chart.sourceSheetId]?.name
    : sheet.name
  if (typeof defaultName !== 'string') {
    return '数据所在的工作表不存在'
  }
  // 空引用为 null，解析不了为 undefined
  const parse = (ref: any): SheetRange | null | undefined => {
    if (isEmpty(ref)) {
      return null
    }
    const parsed = parseRangeRef(ref)
    return parsed ? { sheetName: parsed.sheetName ?? defaultName, range: parsed.range } : undefined
  }
  // 1. 逐个系列
  if (Array.isArray(chart.series) && chart.series.length) {
    const list: NativeSeries[] = []
    for (const item of chart.series) {
      const value = parse(item?.valueRange)
      const category = parse(item?.categoryRange ?? chart.categoryRange)
      const nameRef = parse(item?.nameRef)
      if (!value || category === undefined || nameRef === undefined) {
        return '系列的引用不是一块单元格区域'
      }
      list.push({ value, category, nameRef, name: nameRef ? undefined : item?.name })
    }
    return list
  }
  // 2. 数值区域按列（行）切成系列
  const value = parse(chart.valueRange)
  const category = parse(chart.categoryRange)
  if (!value || category === undefined) {
    return '数据区域不是一块单元格区域'
  }
  const byRow = chart.seriesOrientation === 'rows'
  const { row, column } = value.range
  const cells = findSheet(snapshot, value.sheetName)?.cellData ?? {}
  const header = byRow ? column[0] - 1 : row[0] - 1
  const count = byRow ? row[1] - row[0] + 1 : column[1] - column[0] + 1
  const headerAt = (i: number): CellRange =>
    byRow
      ? { row: [row[0] + i, row[0] + i], column: [header, header] }
      : { row: [header, header], column: [column[0] + i, column[0] + i] }
  let hasHeader = false
  for (let i = 0; header >= 0 && chart.hasSeriesHeader !== false && i < count; i++) {
    const at = headerAt(i)
    hasHeader ||= !isEmpty(cellText(cells[at.row[0]]?.[at.column[0]]))
  }
  return Array.from({ length: count }, (_, i) => ({
    value: {
      sheetName: value.sheetName,
      range: byRow
        ? { row: [row[0] + i, row[0] + i], column }
        : { row, column: [column[0] + i, column[0] + i] }
    },
    category,
    nameRef: hasHeader ? { sheetName: value.sheetName, range: headerAt(i) } : null
  }))
}

/**
 * 各系列是否正好是图表所在工作表里「左侧一列分类、紧挨着的若干列数值、上方可有一行系列名」的矩形（旧图表的数据区域）：
 * 系列名要么都取数值上方一行的单元格，要么都没有（这时上方一行须为空，否则 AJ 会把它当系列名）
 *
 * @return 数据区域与是否有标题行；不是时返回 null，按显式系列导入
 */
const asRectangle = (
  list: NativeSeries[],
  sheet: Record<string, any>
): { range: CellRange; hasHeader: boolean } | null => {
  const name = String(sheet.name ?? '')
  const own = (ref: SheetRange | null) => !ref || sameSheet(ref.sheetName, name)
  if (
    !list.every(
      (item) => item.category && own(item.category) && own(item.value) && own(item.nameRef)
    )
  ) {
    return null
  }
  const rows = list[0].value.range.row
  const first = list[0].value.range.column[0]
  const category = list[0].category!.range
  const sameRange = (a: CellRange, b: CellRange) =>
    a.row[0] === b.row[0] &&
    a.row[1] === b.row[1] &&
    a.column[0] === b.column[0] &&
    a.column[1] === b.column[1]
  const columnRange = (column: number): CellRange => ({ row: rows, column: [column, column] })
  if (!sameRange(category, columnRange(first - 1))) {
    return null
  }
  if (
    !list.every(
      (item, i) =>
        sameRange(item.value.range, columnRange(first + i)) &&
        sameRange(item.category!.range, category)
    )
  ) {
    return null
  }
  const headerRow = rows[0] - 1
  const named = list.every(
    (item, i) =>
      item.nameRef &&
      sameRange(item.nameRef.range, { row: [headerRow, headerRow], column: [first + i, first + i] })
  )
  const unnamed = list.every((item) => !item.nameRef && isEmpty(item.name))
  if (!named && !unnamed) {
    return null
  }
  if (unnamed && headerRow >= 0) {
    const cells = sheet.cellData ?? {}
    if (list.some((_, i) => !isEmpty(cellText(cells[headerRow]?.[first + i])))) {
      return null
    }
  }
  return {
    range: {
      row: [named ? headerRow : rows[0], rows[1]],
      column: [first - 1, first + list.length - 1]
    },
    hasHeader: named
  }
}

/**
 * 各系列写成显式系列（文件注释的 1.3）：AJ 只有一条分类轴，各系列的分类须是同一块一行或一列的区域；
 * 数值是一行或一列，系列名引用是一格
 *
 * @return 显式系列；表达不了时返回原因
 */
const toSeriesRefs = (list: NativeSeries[]): AjChartSeriesRefs | string => {
  const category = list[0].category
  if (!category) {
    return '没有分类区域'
  }
  if (!isLine(category.range)) {
    return '分类不是一行或一列'
  }
  // 分类、数值一格时也写成区域（见 formatSheetRef），系列名是一格
  const categoryRef = formatSheetRef(category, true)
  const series: AjChartSeriesRefs['series'] = []
  for (const item of list) {
    if (
      !item.category ||
      formatSheetRef(item.category, true).toLowerCase() !== categoryRef.toLowerCase()
    ) {
      return '各系列的分类不是同一块区域'
    }
    if (!isLine(item.value.range)) {
      return '系列的数值不是一行或一列'
    }
    const valueRef = formatSheetRef(item.value, true)
    if (item.nameRef) {
      const { row, column } = item.nameRef.range
      if (row[0] !== row[1] || column[0] !== column[1]) {
        return '系列名不是一个单元格'
      }
      series.push({ nameRef: formatSheetRef(item.nameRef), valueRef })
    } else if (!isEmpty(item.name)) {
      series.push({ name: String(item.name), valueRef })
    } else {
      series.push({ valueRef })
    }
  }
  return {
    categoryRef,
    series
  }
}

/**
 * 一个通用图表描述转成 AJ 图表的绘图项，规则见文件注释的 2
 *
 * @return 绘图项；转不了时返回原因
 */
const toAjChartDrawing = (
  snapshot: Record<string, any>,
  chart: NativeSheetChart
): { sheetId: string; drawing: Record<string, any> } | string => {
  // 1. 类型与工作表；平滑折线换成 line|smooth（各系列须一致）
  let ajType = CHART_TYPE_PAIRS.find(([, native]) => native === chart.chartType)?.[0]
  if (!ajType) {
    return `类型 ${chart.chartType || '未知'} 没有对应的 AJ 图表`
  }
  if (chart.isChartSheet) {
    return '是独立的图表工作表'
  }
  if (chart.yAxisScale === 'log') {
    return '用了对数坐标轴'
  }
  if ((chart.trendline && chart.trendline !== 'none') || chart.errorBars?.length || chart.threeD) {
    return '带趋势线、误差线或三维效果'
  }
  const sheetId = String(chart.sheetId ?? '')
  const sheet = snapshot.sheets?.[sheetId]
  if (!sheet) {
    return '所在的工作表不存在'
  }
  if (ajType === 'line|default') {
    const flags: boolean[] = chart.series?.length
      ? chart.series.map((item: any) => item?.smooth ?? chart.smooth === true)
      : [chart.smooth === true]
    if (flags.some((flag) => flag !== flags[0])) {
      return '各系列的平滑设置不同'
    }
    if (flags[0]) {
      ajType = 'line|smooth'
    }
  }
  // 2. 各系列的引用
  const list = nativeSeries(snapshot, chart, sheet)
  if (typeof list === 'string') {
    return list
  }
  // 3. 数据：图表所在工作表里的矩形用数据区域（同旧图表），其他写成显式系列；标题行列固定，不按内容识别
  let chartData: { v: any; m: string }[][]
  let rangeArray: CellRange[] = []
  let rangeTxt: string
  let seriesRefs: AjChartSeriesRefs | undefined
  let hasHeader = true
  const rectangle = asRectangle(list, sheet)
  if (rectangle) {
    const { range } = rectangle
    const cells = sheet.cellData ?? {}
    hasHeader = rectangle.hasHeader
    chartData = []
    for (let r = range.row[0]; r <= range.row[1]; r++) {
      const line: { v: any; m: string }[] = []
      for (let c = range.column[0]; c <= range.column[1]; c++) {
        const text = cellText(cells[r]?.[c])
        line.push({ v: text, m: isEmpty(text) ? '' : String(text) })
      }
      chartData.push(line)
    }
    rangeArray = [range]
    rangeTxt = rangeText(range)
  } else {
    const refs = toSeriesRefs(list)
    if (typeof refs === 'string') {
      return refs
    }
    const data = readSeriesChartData(snapshot, refs)
    if (typeof data === 'string') {
      return data
    }
    chartData = data
    seriesRefs = refs
    rangeTxt = [refs.categoryRef, ...refs.series.map((item) => item.valueRef)].join(',')
  }
  // 4. 图表设置：同「插入图表」；标题、图例按原生图表
  const id = newChartId()
  let chartOptions = createChartOptions(id, `echarts|${ajType}`, chartData, rangeArray, rangeTxt)
  chartOptions.rangeRowCheck = { exits: hasHeader, range: [0, 0] }
  chartOptions.rangeColCheck = { exits: true, range: [0, 0] }
  if (seriesRefs) {
    chartOptions.seriesRefs = seriesRefs
  }
  chartOptions = refreshChartOptions(chartOptions)
  if (chart.title) {
    chartOptions.defaultOption.title = {
      ...chartOptions.defaultOption.title,
      show: true,
      text: chart.title
    }
  }
  applyNativeLegend(chartOptions, chart)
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
  if (!charts.length) {
    return problems
  }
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
  if (added) {
    writeDrawings(snapshot, drawings)
  }
  return problems
}
