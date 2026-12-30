/**
 * 打印模板关联数据集的取数结果 → 交给 HiPrint 的数据，结构同样例 JSON（printSample），渲染、打印、下载 PDF 共用 PrintPreview。
 * 单份：首行字段供单据、标签的普通字段，全部行放进 PRINT_DATA_SET_ROWS_FIELD 供表格（同一数据集的多行）；
 * 批量：每行一份独立标签，页码续排。只有一个数据集，不引入多数据集
 */
import type { PrintSampleData } from './print-sample'

import { collectPrintSampleFields } from './print-sample'

export const PRINT_DATA_SET_ROWS_FIELD = '_rows' // 单份时数据集全部行所在的字段：表格绑定它，表格列绑定行内字段

/** 数据集数据的打印方式 */
export type PrintDataSetMode = 'single' | 'batch'

export const PRINT_DATA_SET_MODES: { label: string; value: PrintDataSetMode }[] = [
  { label: '单份：首行字段，表格为全部行', value: 'single' },
  { label: '批量：每行一份', value: 'batch' }
]

const isPlainObject = (value: unknown): value is Record<string, any> =>
  Object.prototype.toString.call(value) === '[object Object]'

/**
 * 按打印方式组装数据
 *
 * @return 没有数据行时返回 undefined，调用方提示空结果、不渲染
 */
export const buildPrintDataSetData = (
  rows: Record<string, any>[] | null | undefined,
  mode: PrintDataSetMode
): PrintSampleData | undefined => {
  const list = (rows || []).filter(isPlainObject)
  if (!list.length) {
    return undefined
  }
  if (mode === 'batch') {
    return list.map((row) => ({ ...row }))
  }
  return {
    ...list[0],
    [PRINT_DATA_SET_ROWS_FIELD]: list
  }
}

/**
 * 数据集的可绑定字段：数据集结果样例的字段名，加上试查结果前几行的字段（嵌套对象按 a.b、数组为表格，同样例）；
 * 另列出 PRINT_DATA_SET_ROWS_FIELD 表格，列为同一批字段
 */
export const collectPrintDataSetFields = (
  sampleFields?: string[] | null,
  rows?: Record<string, any>[] | null
) => {
  // 无原型对象：constructor、__proto__ 这类字段名按普通键收集
  const record: Record<string, any> = Object.create(null)
  for (const name of sampleFields || []) record[name] = ''
  for (const row of (rows || []).filter(isPlainObject).slice(0, 20)) {
    for (const [key, value] of Object.entries(row)) {
      if (record[key] === undefined || record[key] === '') {
        record[key] = value
      }
    }
  }
  const flat = { ...record }
  return collectPrintSampleFields({ ...flat, [PRINT_DATA_SET_ROWS_FIELD]: [flat] })
}
