/**
 * Excel 查看设置（工作簿 JSON 里的 ajViewConfig）的读取，以及查看器收起空白区域时的有内容范围计算
 */
import type { AjExcelViewConfig } from '@/api/report/ajreport/excel'

/** 查看设置在工作表 JSON 里的键，同后端 AjLuckysheetConstants#KEY_VIEW_CONFIG */
export const VIEW_CONFIG_KEY = 'ajViewConfig'

/** 第一个带查看设置的工作表里的设置，同后端 AjXlsExportUtil#getViewConfig；没有时返回 undefined */
export const getViewConfig = (sheets: any[]): AjExcelViewConfig | undefined => {
  const config = sheets.find(
    (sheet) => sheet?.[VIEW_CONFIG_KEY] && typeof sheet[VIEW_CONFIG_KEY] === 'object'
  )
  return config?.[VIEW_CONFIG_KEY]
}

/** Luckysheet 的默认列宽、行高（像素），同后端 AjXlsExportUtil 的 PREVIEW_DEFAULT_* */
const DEFAULT_COLUMN_WIDTH = 73
const DEFAULT_ROW_HEIGHT = 19
/** 按像素找行列时的最大下标，避免全部隐藏时死循环（同 xlsx 的最大行号） */
const MAX_INDEX = 1_048_575

/**
 * 一行（列）占的像素，同 Luckysheet 与后端 AjXlsExportUtil 的 PreviewAxis：隐藏的为 0；显式设置的宽高（含 0）按设置值，
 * 没有设置的按默认值；再加 1px 网格线
 */
const sizeAt = (
  i: number,
  lengths: Record<string, number> | undefined,
  hidden: Record<string, any> | undefined,
  defaultLength: number
) => {
  if (hidden?.[i] != null) return 0
  const length = lengths?.[i] == null ? NaN : Number(lengths[i])
  return (Number.isFinite(length) && length >= 0 ? length : defaultLength) + 1
}

/** 像素位置所在的行（列）下标 */
const indexAt = (
  px: number,
  lengths: Record<string, number> | undefined,
  hidden: Record<string, any> | undefined,
  defaultLength: number
) => {
  let end = 0
  for (let i = 0; i < MAX_INDEX; i++) {
    end += sizeAt(i, lengths, hidden, defaultLength)
    if (end >= px) return i
  }
  return MAX_INDEX
}

/**
 * 工作表有内容的行数、列数（上游跟进 UP-F04）：单元格（含只有样式的空白单元格）、合并、边框、图片占到的最大行列；
 * 都没有时返回 null，查看器不改工作表大小
 */
export const getUsedSize = (sheet: any): { row: number; column: number } | null => {
  let maxRow = -1
  let maxColumn = -1
  const mark = (r: any, c: any) => {
    if (Number.isFinite(r) && r > maxRow) maxRow = r
    if (Number.isFinite(c) && c > maxColumn) maxColumn = c
  }
  const config = sheet?.config ?? {}
  for (const cell of sheet?.celldata ?? []) {
    if (cell?.v == null) continue
    mark(cell.r, cell.c)
  }
  for (const merge of Object.values<any>(config.merge ?? {})) {
    mark(merge?.r + merge?.rs - 1, merge?.c + merge?.cs - 1)
  }
  for (const border of config.borderInfo ?? []) {
    if (border?.rangeType === 'cell') {
      mark(border.value?.row_index, border.value?.col_index)
      continue
    }
    for (const range of border?.range ?? []) {
      mark(range?.row?.[1], range?.column?.[1])
    }
  }
  for (const image of Object.values<any>(sheet?.images ?? {})) {
    const bottom = Number(image?.default?.top) + Number(image?.default?.height)
    const right = Number(image?.default?.left) + Number(image?.default?.width)
    if (!Number.isFinite(bottom) || !Number.isFinite(right)) continue
    mark(
      indexAt(
        bottom,
        config.rowlen,
        config.rowhidden,
        Number(sheet.defaultRowHeight) || DEFAULT_ROW_HEIGHT
      ),
      indexAt(
        right,
        config.columnlen,
        config.colhidden,
        Number(sheet.defaultColWidth) || DEFAULT_COLUMN_WIDTH
      )
    )
  }
  return maxRow < 0 || maxColumn < 0 ? null : { row: maxRow + 1, column: maxColumn + 1 }
}
