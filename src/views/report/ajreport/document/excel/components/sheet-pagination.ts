/**
 * Excel 查看器的展示分页（上游跟进 AF.23）：把预览快照里的一个工作表按行切页，只影响浏览器里的显示。
 *
 * 语义：
 * 1. 服务端仍按查询参数返回完整的预览快照（公式已按全部数据算好），这里不重新取数、不重算；导出、打印仍是完整工作簿
 * 2. 只切一个工作表：查看设置里选的工作表，没选或找不到（含已隐藏）时为第一个可见的工作表；其他工作表原样保留，仍可切换查看。
 *    Univer 挂载时总是显示排在最前的可见工作表，所以分页的工作表不是第一个时，查看器里把它的标签移到最前（只影响显示顺序）
 * 3. 从第 1 行起的 headerRows 行是表头，每页都显示；其后到最后一行有内容（含只有样式的格、合并、图片、图表）为表体，
 *    隐藏行不计入，按 pageSize 行切页，表尾（合计行等）随表体落在最后一页
 * 4. 跨页的合并：裁到本页的部分；合并的左上格不在本页时，把它的内容带到本页的第一格，续页上仍能看到值。
 *    表头与表体之间的合并只保留表头部分
 * 5. 图片、图表：锚点（左上角）在表头的保留；在表体的只出现在锚点所在的页，按行号平移
 * 6. 按行切页，不按记录：一条记录占多行（如分组合并）时可能被分到两页，跨页合并按第 4 条处理
 * 7. 条件格式：分页工作表的规则都只看格子本身（见 canPageConditionalFormats）时，区间按行号映射到本页；
 *    跨页合并的左上格内容带到续页时，命中原左上格的规则也映射到带过去的那一格；
 *    有规则命中合并里左上格以下的格、却不命中左上格时（带过去的值会被标错）不分页，查看器显示完整工作表并提示。
 *    有其他规则（公式、平均值、前几名、重复值、数据条、色阶、图标集等要看整个区间或别的格子的）时不分页，
 *    查看器显示完整工作表并提示，避免在本页标错。其他工作表的规则原样保留，不影响分页
 * 8. 筛选：分页工作表有生效的筛选（有筛选条件或已筛掉的行，资源里按整张表的行号记录）时不分页，查看器显示完整工作表并提示；
 *    只有筛选范围、没有条件时照常分页
 * 9. 其他插件的资源（数据验证、没有生效的筛选）原样保留，不随行号平移
 */
import type { AjExcelPaginationConfig } from './view-config'
import { AJ_EXCEL_PAGE_SIZES } from '@/views/report/ajreport/utils'

import {
  getDrawings,
  getUsedSize,
  RESOURCE_CONDITIONAL_FORMATTING,
  RESOURCE_DRAWING
} from './view-config'

/** 分页的结果 */
export interface SheetPageResult {
  snapshot: Record<string, any> // 当前页的快照：其他工作表不变
  sheetId: string
  sheetName: string
  total: number // 表体行数（不含表头、隐藏行）
  page: number // 实际的页码（超出范围时已收回）
  pageSize: number
}

/** 分页的工作表：配置的工作表存在且未隐藏时用它，否则为第一个可见的工作表；都没有时为 null */
export const resolvePagedSheetId = (
  snapshot: Record<string, any>,
  config?: AjExcelPaginationConfig
): string | null => {
  const sheets = snapshot?.sheets ?? {}
  const visible = ((snapshot?.sheetOrder ?? []) as string[]).filter(
    (id) => sheets[id] && !sheets[id].hidden
  )
  if (config?.sheetId && visible.includes(config.sheetId)) {
    return config.sheetId
  }
  return visible[0] ?? null
}

/** 绘图项的锚点：sheetTransform、axisAlignSheetTransform 两份同时平移 */
const shiftDrawing = (drawing: any, delta: number) => {
  const copy = { ...drawing }
  for (const key of ['sheetTransform', 'axisAlignSheetTransform']) {
    const transform = drawing?.[key]
    if (!transform) {
      continue
    }
    copy[key] = {
      ...transform,
      from: transform.from
        ? { ...transform.from, row: transform.from.row + delta }
        : transform.from,
      to: transform.to ? { ...transform.to, row: transform.to.row + delta } : transform.to
    }
  }
  return copy
}

/** 绘图项锚点所在的行 */
const drawingRow = (drawing: any): number | null => {
  const from = (drawing?.sheetTransform ?? drawing?.axisAlignSheetTransform)?.from
  return from && Number.isFinite(Number(from.row)) ? Number(from.row) : null
}

/**
 * 只看格子本身的条件格式（Univer highlightCell 的子类型）：数值比较、文本、发生日期（timePeriod），每格只按自己的值判断，
 * 换了行号结果不变。其他子类型（formula、average、rank、uniqueValues、duplicateValues）要看别的格子或整个区间
 */
const CELL_LOCAL_SUBTYPES = ['number', 'text', 'timePeriod']
/** 区间类型，同 Univer RANGE_TYPE：普通、整行按行号映射；整列、全表不分行，原样保留 */
const RANGE_TYPE_NORMAL = 0
const RANGE_TYPE_ROW = 1
const RANGE_TYPE_COLUMN = 2
const RANGE_TYPE_ALL = 3

/** 区间不分行（整列、全表） */
const isWholeColumn = (range: any) =>
  range?.rangeType === RANGE_TYPE_COLUMN || range?.rangeType === RANGE_TYPE_ALL

/** 规则能按行号映射：highlightCell 的只看格子本身的子类型，且每个区间都是认得的类型、行号是数字 */
const isCellLocalRule = (item: any) =>
  item?.rule?.type === 'highlightCell' &&
  CELL_LOCAL_SUBTYPES.includes(item.rule.subType) &&
  Array.isArray(item.ranges) &&
  item.ranges.length > 0 &&
  item.ranges.every(
    (range: any) =>
      isWholeColumn(range) ||
      ([undefined, RANGE_TYPE_NORMAL, RANGE_TYPE_ROW].includes(range?.rangeType) &&
        Number.isInteger(range.startRow) &&
        Number.isInteger(range.endRow))
  )

/**
 * 条件格式资源里某个工作表的规则
 *
 * @return all 为整个资源（{ 工作表编号: 规则[] }），index 为资源的下标，rules 为该工作表的规则（没有时为空数组）；
 *         没有条件格式资源时为 undefined，资源解析不了时为 null
 */
const readConditionalRules = (
  snapshot: Record<string, any>,
  sheetId: string
): { all: Record<string, any>; index: number; rules: any[] } | null | undefined => {
  const index = (snapshot.resources ?? []).findIndex(
    (item: any) => item?.name === RESOURCE_CONDITIONAL_FORMATTING
  )
  if (index < 0 || !snapshot.resources[index]?.data) {
    return undefined
  }
  try {
    const all = JSON.parse(snapshot.resources[index].data)
    if (!all || typeof all !== 'object') {
      return null
    }
    const rules = all[sheetId]
    if (rules == null) {
      return {
        all,
        index,
        rules: []
      }
    }
    return Array.isArray(rules) ? { all, index, rules } : null
  } catch {
    return null
  }
}

/**
 * 分页工作表的条件格式能否按行号映射到本页：没有规则，或规则都只看格子本身时为 true；
 * 有公式、要看整个区间的、不认得的规则，或资源解析不了时为 false，查看器回退到完整工作表并提示
 */
export const canPageConditionalFormats = (snapshot: Record<string, any>, sheetId: string) => {
  const conditional = readConditionalRules(snapshot, sheetId)
  if (conditional === undefined) {
    return true
  }
  return !!conditional && conditional.rules.every(isCellLocalRule)
}

/** 筛选资源的名称，同 Univer 筛选插件 */
const RESOURCE_FILTER = 'SHEET_FILTER_PLUGIN'

/** 工作表有生效的筛选：有筛选条件或已筛掉的行；资源解析不了时也按有处理（宁可不分页） */
const hasActiveFilter = (snapshot: Record<string, any>, sheetId: string) => {
  const resource = (snapshot.resources ?? []).find((item: any) => item?.name === RESOURCE_FILTER)
  if (!resource?.data) {
    return false
  }
  try {
    const filter = JSON.parse(resource.data)?.[sheetId]
    return !!filter && (filter.filterColumns?.length > 0 || filter.cachedFilteredOut?.length > 0)
  } catch {
    return true
  }
}

/**
 * 分页工作表不能分页的原因：有生效的筛选、或有不能按页映射的条件格式；能分页时为 null。
 * 只看这一张表，与页码无关，查看器据此显示完整工作表并提示
 */
export const getPagingFallbackReason = (
  snapshot: Record<string, any>,
  sheetId: string
): string | null => {
  if (hasActiveFilter(snapshot, sheetId)) {
    return '启用了筛选（筛选结果按整张表的行号记录），分页后会错位'
  }
  if (!canPageConditionalFormats(snapshot, sheetId)) {
    return '含公式、数据条、色阶等要按整个区间计算的条件格式，分页后可能标错'
  }
  if (hasCarriedAnchorConflict(snapshot, sheetId)) {
    return '有条件格式只覆盖合并单元格的下方格、不含左上格，分页后续页上合并的值会被标错'
  }
  return null
}

/** 区间是否包含某一列第 rowFrom ~ rowTo 行中的任一格：整列、全表、整行按各自的维度判断 */
const rangeHits = (range: any, rowFrom: number, rowTo: number, column: number) => {
  if (range?.rangeType === RANGE_TYPE_ALL) {
    return true
  }
  const inRows =
    range?.rangeType === RANGE_TYPE_COLUMN || (rowTo >= range.startRow && rowFrom <= range.endRow)
  const inColumns =
    range?.rangeType === RANGE_TYPE_ROW ||
    (column >= range.startColumn && column <= range.endColumn)
  return inRows && inColumns
}

/** 区间是否包含某一格 */
const rangeCovers = (range: any, row: number, column: number) => rangeHits(range, row, row, column)

/**
 * 跨页合并的左上格带到续页时会不会被标错：合并里左上格以下的任一行都可能成为某页的首行（随每页行数变化），
 * 带过去的值落在那一格上；有规则命中这些格却不命中左上格时，带过去的值会被染上不属于它的颜色。
 * 与页码、每页行数无关，规则须已通过 canPageConditionalFormats
 */
const hasCarriedAnchorConflict = (snapshot: Record<string, any>, sheetId: string) => {
  const rules = readConditionalRules(snapshot, sheetId)?.rules ?? []
  if (rules.length === 0) {
    return false
  }
  const sheet = snapshot.sheets?.[sheetId]
  return ((sheet?.mergeData ?? []) as any[]).some(({ startRow, endRow, startColumn }) => {
    // 只有左上格有内容才会被带到续页
    if (!(endRow > startRow) || !sheet.cellData?.[startRow]?.[startColumn]) {
      return false
    }
    return rules.some(
      (item) =>
        !item.ranges.some((range: any) => rangeCovers(range, startRow, startColumn)) &&
        item.ranges.some((range: any) => rangeHits(range, startRow + 1, endRow, startColumn))
    )
  })
}

/** 区间映射到本页：整列、全表的原样保留；其他的取落在本页的行，本页行号连续的合成一个区间 */
const mapRange = (range: any, mapping: Map<number, number>): any[] => {
  if (isWholeColumn(range)) {
    return [range]
  }
  const { startRow, endRow } = range
  const result: any[] = []
  let run: any = null
  // mapping 按本页行号从小到大
  for (const [source, target] of mapping) {
    if (source < startRow || source > endRow) {
      continue
    }
    if (run && target === run.endRow + 1) {
      run.endRow = target
    } else {
      run = { ...range, startRow: target, endRow: target }
      result.push(run)
    }
  }
  return result
}

/**
 * 切出第 page 页
 *
 * @param snapshot 预览快照（不修改）
 * @param config 展示分页设置，enabled 为 true
 * @param page 页码，从 1 起；超出范围时收回到首页或末页
 * @param pageSize 每页行数；为空时用设置里的
 * @return 当前页；没有可分页的工作表，或它不能分页（见 getPagingFallbackReason）时为 null（查看器按不分页显示）
 */
export const paginateSnapshot = (
  snapshot: Record<string, any>,
  config: AjExcelPaginationConfig,
  page: number,
  pageSize?: number
): SheetPageResult | null => {
  const sheetId = resolvePagedSheetId(snapshot, config)
  if (!sheetId || getPagingFallbackReason(snapshot, sheetId)) {
    return null
  }
  const sheet = snapshot.sheets[sheetId]
  const drawingResource = getDrawings(snapshot)
  const size = pageSize || config.pageSize || AJ_EXCEL_PAGE_SIZES[0]

  // 1. 表头、表体的行：表体到最后一行有内容为止，去掉隐藏行
  const used = getUsedSize(sheet, drawingResource[sheetId] ?? [])
  const lastRow = used ? used.rowCount - 1 : -1
  const headerRows = Math.min(Math.max(Math.floor(config.headerRows ?? 1), 0), lastRow + 1)
  const rowData = sheet.rowData ?? {}
  const bodyRows: number[] = []
  for (let row = headerRows; row <= lastRow; row++) {
    if (!rowData[row]?.hd) {
      bodyRows.push(row)
    }
  }
  const pageCount = Math.max(1, Math.ceil(bodyRows.length / size))
  const current = Math.min(Math.max(Math.floor(page) || 1, 1), pageCount)
  const pageRows = bodyRows.slice((current - 1) * size, current * size)
  // 原行号 → 本页行号：表头不变，表体接在表头之后
  const mapping = new Map<number, number>()
  for (let row = 0; row < headerRows; row++) mapping.set(row, row)
  pageRows.forEach((row, index) => mapping.set(row, headerRows + index))

  // 2. 单元格、行高
  const cellData: Record<string, any> = {}
  const nextRowData: Record<string, any> = {}
  for (const [row, target] of mapping) {
    if (sheet.cellData?.[row]) {
      cellData[target] = sheet.cellData[row]
    }
    if (rowData[row]) {
      nextRowData[target] = rowData[row]
    }
  }

  // 3. 合并：表头内的保留；跨表头、表体的只留表头部分；表体内的裁到本页，左上格不在本页时把内容带到本页的第一格
  const mergeData: any[] = []
  // 带到续页的左上格：原位置 → 本页位置，条件格式据此补映射
  const carriedAnchors: { row: number; column: number; target: number }[] = []
  for (const merge of sheet.mergeData ?? []) {
    const { startRow, endRow, startColumn, endColumn } = merge
    if (endRow < headerRows) {
      mergeData.push(merge)
      continue
    }
    if (startRow < headerRows) {
      if (headerRows - 1 > startRow || endColumn > startColumn) {
        mergeData.push({ ...merge, endRow: headerRows - 1 })
      }
      continue
    }
    const rows = pageRows.filter((row) => row >= startRow && row <= endRow)
    if (rows.length === 0) {
      continue
    }
    const top = mapping.get(rows[0])!
    const bottom = mapping.get(rows[rows.length - 1])!
    if (rows[0] !== startRow) {
      const anchor = sheet.cellData?.[startRow]?.[startColumn]
      if (anchor) {
        cellData[top] = { ...cellData[top], [startColumn]: anchor }
        carriedAnchors.push({ row: startRow, column: startColumn, target: top })
      }
    }
    if (bottom > top || endColumn > startColumn) {
      mergeData.push({ ...merge, startRow: top, endRow: bottom })
    }
  }

  // 4. 图片、图表：锚点在表头的保留，在表体的只出现在锚点所在的页
  let resources = snapshot.resources
  const drawingIndex = (snapshot.resources ?? []).findIndex(
    (item: any) => item?.name === RESOURCE_DRAWING
  )
  if (drawingIndex >= 0) {
    try {
      const all = JSON.parse(snapshot.resources[drawingIndex].data) ?? {}
      const own = all[sheetId]
      if (own?.data) {
        const data: Record<string, any> = {}
        for (const [id, drawing] of Object.entries<any>(own.data)) {
          const row = drawingRow(drawing)
          if (row == null || row < headerRows) {
            data[id] = drawing
          } else if (mapping.has(row)) {
            data[id] = shiftDrawing(drawing, mapping.get(row)! - row)
          }
        }
        const order = ((own.order ?? []) as string[]).filter((id) => data[id])
        resources = [...snapshot.resources]
        resources[drawingIndex] = {
          ...snapshot.resources[drawingIndex],
          data: JSON.stringify({ ...all, [sheetId]: { ...own, data, order } })
        }
      }
    } catch {
      // 绘图资源解析失败时原样保留，由运行时处理
    }
  }

  // 5. 条件格式：本表的规则（都只看格子本身，开头已检查）按行号映射到本页，不在本页的去掉；其他工作表的不变。
  //    命中原左上格的规则，在带到续页的那一格上同样生效（规则只看格子本身，换位置结果不变）
  const conditional = readConditionalRules(snapshot, sheetId)
  if (conditional && conditional.rules.length > 0) {
    const rules = conditional.rules
      .map((item) => ({
        ...item,
        ranges: [
          ...item.ranges.flatMap((range: any) => mapRange(range, mapping)),
          ...carriedAnchors
            .filter((anchor) =>
              item.ranges.some((range: any) => rangeCovers(range, anchor.row, anchor.column))
            )
            .map((anchor) => ({
              startRow: anchor.target,
              endRow: anchor.target,
              startColumn: anchor.column,
              endColumn: anchor.column,
              rangeType: RANGE_TYPE_NORMAL
            }))
        ]
      }))
      .filter((item) => item.ranges.length > 0)
    resources = [...resources]
    resources[conditional.index] = {
      ...resources[conditional.index],
      data: JSON.stringify({ ...conditional.all, [sheetId]: rules })
    }
  }

  // 6. 组装：分页的工作表放到标签最前（Univer 总是显示最前的可见工作表）；行数留几行空白，同不分页时的观感
  const pagedSheet = {
    ...sheet,
    cellData,
    rowData: nextRowData,
    mergeData,
    rowCount: headerRows + pageRows.length + 5
  }
  const order = ((snapshot.sheetOrder ?? []) as string[]).filter((id) => id !== sheetId)
  return {
    snapshot: {
      ...snapshot,
      sheetOrder: [sheetId, ...order],
      sheets: { ...snapshot.sheets, [sheetId]: pagedSheet },
      resources
    },
    sheetId,
    sheetName: sheet.name || sheetId,
    total: bodyRows.length,
    page: current,
    pageSize: size
  }
}
