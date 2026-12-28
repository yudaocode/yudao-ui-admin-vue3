/**
 * Excel 报表 XLSX 导入导出的两种处理方式（服务端、浏览器）共用的逻辑，设计器导入见 xlsx-import-form.vue，查看器导出见 viewer/index.vue。
 * 1. 服务端处理：导入上传给后端用 POI 解析（AjXlsxSnapshotImporter），导出由后端按查询参数重新取数生成；
 * 2. 浏览器处理：复用资源包 sheets、sheets-workbench 入口的编解码（io.decodeXlsx、encodeXlsxWithReport），文件不上传；
 *    导出只编码查看器里这一版已完成的预览快照（后台、匿名分享各自接口按同一权限取好的数），不重新取数、不请求后台：
 *    公式按预览带的展开后公式写回、预览算好的值作缓存，AjExcelChart 图表按服务端导出的口径转成原生图表，有图表转不了时整次导出失败并列出原因
 *    （见 xlsxNative.ts），编码器报告的警告随文件一起返回、由查看器提示。
 *    导入、导出按各自用到的方法分别开放，见 document/utils/univer-runtime.ts 的 getUniverIoCapabilities、canExportXlsxInBrowser；
 * 3. AJ 合同：图表只认 AjExcelChart 浮动图表（后端 AjExcelChartUtil 展开、导出）。编解码还原的原生图表能对应的转成 AjExcelChart，
 *    转不了的、以及其他组件模板数据（__templateMetadata）后端不展开、不导出，导入时去掉并逐项列入未导入项；
 *    解析出的工作簿在 AJ 里不能正常保存时（同工作台保存前的 checkContract）拒绝导入。两种方式都不自动换另一种方式
 */
import type { UniverSheetsIo } from '@/views/report/ajreport/document/utils'
import type { NativeSheetChart } from './xlsx-native'

import { importDocument } from '@/api/report/ajreport/document'
import { AJ_REPORT_TYPE } from '@/utils/constants'

import { checkContract, summarizeContract } from './univer-workbench'
import { parseSnapshot } from './view-config'
import { fromNativeCharts, toEncodableSnapshot } from './xlsx-native'

/** 处理方式 */
export const XLSX_IO_MODE = {
  SERVER: 'server', // 服务端处理
  BROWSER: 'browser' // 浏览器处理
} as const
export type XlsxIoMode = (typeof XLSX_IO_MODE)[keyof typeof XLSX_IO_MODE]

/** 处理方式的显示名 */
export const xlsxIoModeLabel = (mode: XlsxIoMode) =>
  mode === XLSX_IO_MODE.BROWSER ? '浏览器处理' : '服务端处理'

const CONTENT_MAX_BYTES = 16_777_215 // 报表内容（快照 JSON）的上限：超过时保存不了，导入时就拒绝

/** 组件模板数据：编解码把原生图表等放在快照顶层的 __templateMetadata，或同名插件资源里 */
const TEMPLATE_METADATA_KEY = '__templateMetadata'
const TEMPLATE_METADATA_RESOURCE = 'SHEET_TEMPLATE_METADATA_PLUGIN'
/** 打印设置的副本：编解码把各工作表 custom.printConfig 汇总写进这个资源及 __templateMetadata.printConfig，以工作表上的为准 */
const PRINT_CONFIG_RESOURCE = 'YUDAO_SHEETS_PRINT_CONFIG'

/** 解析出的工作簿：快照，及没有导入或已降级的内容（浏览器处理逐项列出） */
export interface XlsxImportResult {
  snapshot: Record<string, any>
  warnings: string[]
}

/** 字节数显示为 MiB */
const toMiB = (bytes: number) => (bytes / 1024 / 1024).toFixed(1)

/**
 * 解析出的工作簿在 AJ 里不能正常保存、往返时拒绝（同工作台保存前的合同检查；格式标记挂载时补，不查）；
 * 另查 sheetOrder 是不重复、都有对应工作表的一组编号，损坏的快照在替换前拦住
 */
const assertContract = (snapshot: Record<string, any>) => {
  const order: unknown[] = Array.isArray(snapshot.sheetOrder) ? snapshot.sheetOrder : []
  const sheets = snapshot.sheets ?? {}
  // 编号是 sheets 的自有键，且对应的是工作表对象
  const isSheetId = (id: unknown) =>
    typeof id === 'string' &&
    Object.prototype.hasOwnProperty.call(sheets, id) &&
    !!sheets[id] &&
    typeof sheets[id] === 'object' &&
    !Array.isArray(sheets[id])
  const problems = checkContract(summarizeContract(snapshot), { requireFormat: false })
  if (!order.length || new Set(order).size !== order.length || !order.every(isSheetId)) {
    problems.unshift('工作表顺序（sheetOrder）为空、有重复或指向不存在的工作表')
  }
  if (problems.length) {
    throw new Error(`这个工作簿在 AJ 里不能正常保存，没有导入：${problems.join('；')}`)
  }
}

/** 服务端处理：上传给后端用 POI 解析成工作簿快照（不落库） */
export const importXlsxOnServer = async (file: File): Promise<XlsxImportResult> => {
  const result = await importDocument(AJ_REPORT_TYPE.EXCEL, file)
  const snapshot = parseSnapshot(result.content)
  if (!snapshot?.sheetOrder?.length) {
    throw new Error('读取 Excel 文件内容失败，目前不支持 xls 文件')
  }
  assertContract(snapshot)
  return {
    snapshot,
    warnings: []
  }
}

/** 按键排序后比较两份 JSON 值是否相同 */
const sameJson = (a: unknown, b: unknown): boolean => {
  const normalize = (value: any): any =>
    Array.isArray(value)
      ? value.map(normalize)
      : value && typeof value === 'object'
        ? Object.fromEntries(
            Object.keys(value)
              .sort()
              .map((key) => [key, normalize(value[key])])
          )
        : value
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b))
}

/** 是否普通对象（不含数组、null） */
const isPlainObject = (value: unknown): value is Record<string, any> =>
  !!value && typeof value === 'object' && !Array.isArray(value)

/**
 * 核对打印设置的派生副本：编解码先写各工作表的 custom.printConfig，再汇总成副本（首张表的设置，多表不同时另带 bySheetId）。
 * 副本与对应工作表上的设置逐项相同才可以去掉；读不出、为空、指向不存在或没有打印设置的工作表、内容不同时拒绝导入，不按副本改工作表
 */
const assertPrintConfigCopies = (snapshot: Record<string, any>, copies: unknown[]) => {
  const sheets = snapshot.sheets ?? {}
  const order: unknown[] = Array.isArray(snapshot.sheetOrder) ? snapshot.sheetOrder : []
  const problems = new Set<string>()
  for (const copy of copies) {
    if (!isPlainObject(copy)) {
      problems.add('副本读不出')
      continue
    }
    const { bySheetId, ...base } = copy
    if (bySheetId !== undefined && !isPlainObject(bySheetId)) {
      problems.add('副本的 bySheetId 不是对象')
      continue
    }
    const perSheet: Record<string, unknown> = bySheetId
      ? { ...bySheetId }
      : Object.keys(base).length
        ? { [String(order[0])]: base }
        : {}
    if (!Object.keys(perSheet).length) {
      problems.add('副本为空')
      continue
    }
    // 带 bySheetId 时，工作簿级的是首张表的设置，首张表没有时是第一张有设置的表的
    if (bySheetId) {
      const first = perSheet[String(order[0])] ?? Object.values(perSheet)[0]
      if (!sameJson(base, first)) {
        problems.add('副本的工作簿级设置与首张表的不同')
      }
    }
    for (const [sheetId, config] of Object.entries(perSheet)) {
      const sheet = Object.prototype.hasOwnProperty.call(sheets, sheetId) ? sheets[sheetId] : null
      if (!isPlainObject(sheet)) {
        problems.add(`工作表 ${sheetId} 不存在`)
      } else if (!isPlainObject(sheet.custom?.printConfig)) {
        problems.add(`工作表 ${sheet.name || sheetId} 上没有打印设置`)
      } else if (!isPlainObject(config) || !sameJson(sheet.custom.printConfig, config)) {
        problems.add(`工作表 ${sheet.name || sheetId} 的打印设置与副本不同`)
      }
    }
  }
  if (problems.size) {
    throw new Error(
      `这个工作簿的打印设置没能核对，没有导入：${[...problems].join('；')}（YUDAO_SHEETS_PRINT_CONFIG）`
    )
  }
}

/**
 * 去掉编解码带出的组件模板数据（__templateMetadata 及同名插件资源）：AJ 后端不展开、不导出，留着只在设计器里显示，
 * 预览、导出里没有。其中的原生图表能对应的转成 AjExcelChart（见 xlsxNative.ts 的 fromNativeCharts）；
 * 打印设置的副本（printConfig 及 YUDAO_SHEETS_PRINT_CONFIG 资源）与各工作表的 custom.printConfig 核对一致后去掉，不一致时拒绝导入。
 * 返回未导入项的说明
 */
const dropTemplateMetadata = (snapshot: Record<string, any>): string[] => {
  const parts: Record<string, any>[] = []
  const printCopies: unknown[] = []
  if (snapshot[TEMPLATE_METADATA_KEY] && typeof snapshot[TEMPLATE_METADATA_KEY] === 'object') {
    parts.push(snapshot[TEMPLATE_METADATA_KEY])
  }
  delete snapshot[TEMPLATE_METADATA_KEY]
  if (Array.isArray(snapshot.resources)) {
    snapshot.resources = snapshot.resources.filter((item: any) => {
      if (item?.name !== TEMPLATE_METADATA_RESOURCE && item?.name !== PRINT_CONFIG_RESOURCE) {
        return true
      }
      if (item.name === PRINT_CONFIG_RESOURCE) {
        let data: unknown
        try {
          data = JSON.parse(item.data)
        } catch {
          data = undefined
        }
        printCopies.push(data)
        return false
      }
      try {
        const data = JSON.parse(item.data || '{}')
        if (data && typeof data === 'object') {
          parts.push(data)
        }
      } catch {
        parts.push({ unreadable: true })
      }
      return false
    })
  }
  for (const part of parts) {
    if (Object.prototype.hasOwnProperty.call(part, 'printConfig')) {
      printCopies.push(part.printConfig)
      delete part.printConfig
    }
  }
  assertPrintConfigCopies(snapshot, printCopies)
  // 图表：同编码器，顶层的优先，没有时取插件资源里的
  const charts = (parts.find((part) => Array.isArray(part.charts))?.charts ??
    []) as NativeSheetChart[]
  const others = new Set<string>()
  for (const part of parts) {
    for (const [key, value] of Object.entries(part)) {
      if (key !== 'charts' && value != null && !(Array.isArray(value) && value.length === 0)) {
        others.add(key)
      }
    }
  }
  const warnings: string[] = []
  const lost = fromNativeCharts(snapshot, charts)
  if (lost.length) {
    warnings.push(
      `原生图表 ${lost.length} 个没有导入（${lost.join('；')}），请选中数据区域用「插入图表」重建`
    )
  }
  if (others.size) {
    warnings.push(`组件的模板设置（${[...others].join('、')}）没有导入`)
  }
  return warnings
}

/**
 * 浏览器处理：用资源包的编解码在本地解析（不上传文件），编解码报告的丢失项与 AJ 合同去掉的内容都列入未导入项；
 * 转出的快照超过报表内容的上限、或在 AJ 里不能正常保存时拒绝
 */
export const importXlsxInBrowser = async (
  file: File,
  io: Pick<UniverSheetsIo, 'decodeXlsx'>
): Promise<XlsxImportResult> => {
  const decoded = await io.decodeXlsx(new Uint8Array(await file.arrayBuffer()), file.name)
  const snapshot = decoded?.snapshot
  if (!snapshot?.sheetOrder?.length) {
    throw new Error('读取 Excel 文件内容失败，文件里没有工作表')
  }
  const warnings = (decoded.warnings ?? []).map((item) => item.message)
  warnings.push(...dropTemplateMetadata(snapshot))
  const bytes = new TextEncoder().encode(JSON.stringify(snapshot)).byteLength
  if (bytes > CONTENT_MAX_BYTES) {
    throw new Error(
      `转出的工作簿快照 ${toMiB(bytes)} MiB，超过报表内容的上限 ${toMiB(CONTENT_MAX_BYTES)} MiB，保存不了`
    )
  }
  assertContract(snapshot)
  return {
    snapshot,
    warnings
  }
}

/** 浏览器导出的结果：文件内容，及编码器报告的没有保留或已降级的内容（可读说明；没有时为空） */
export interface XlsxExportResult {
  bytes: Uint8Array<ArrayBuffer>
  warnings: string[]
}

/**
 * 浏览器处理导出：把查看器的预览快照（完整工作簿，不是分页、收起空白后的显示用快照）转成通用编码器能原样编码的快照后，
 * 用 io.encodeXlsxWithReport 编码，不请求后台。有 AJ 图表转不了原生图表时抛错，列出原因（见 xlsxNative.ts 的 toEncodableSnapshot）；
 * 编码器报告的警告（如跳过了暂不支持的图表）不影响生成文件，转成可读说明返回（原因文字，多处时注明共几处）
 */
export const exportXlsxInBrowser = async (
  preview: Record<string, any>,
  io: Pick<UniverSheetsIo, 'encodeXlsxWithReport'>
): Promise<XlsxExportResult> => {
  const snapshot = toEncodableSnapshot(preview)
  const report = await io.encodeXlsxWithReport(snapshot)
  if (!(report?.bytes instanceof Uint8Array)) {
    throw new Error('编码器没有返回文件内容')
  }
  const warnings = (Array.isArray(report.warnings) ? report.warnings : []).map((item) => {
    const text = item.message || item.code
    const times = item.count > 1 ? `，共 ${item.count} 处` : ''
    return text + times
  })
  return {
    bytes: report.bytes,
    warnings
  }
}
