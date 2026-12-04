/**
 * Excel 报表 XLSX 导入导出的两种处理方式（服务端、浏览器）共用的逻辑，设计器导入见 XlsxImportForm.vue，查看器导出见 viewer/index.vue。
 * 1. 服务端处理：导入上传给后端用 POI 解析（AjXlsxSnapshotImporter），导出由后端按查询参数重新取数生成；
 * 2. 浏览器处理：复用资源包 sheets、sheets-workbench 入口的编解码（io.decodeXlsx、encodeXlsx），文件不上传；
 *    导出只编码查看器里这一版已完成的预览快照（后台、匿名分享各自接口按同一权限取好的数），不重新取数、不请求后台：
 *    公式按预览带的展开后公式写回、预览算好的值作缓存，AjExcelChart 图表按服务端导出的口径转成原生图表，有图表转不了时整次导出失败并列出原因
 *    （见 xlsxNative.ts）。是否开放见 univerRuntime.ts 的 getUniverIoCapabilities；
 * 3. AJ 合同：图表只认 AjExcelChart 浮动图表（后端 AjExcelChartUtil 展开、导出）。编解码还原的原生图表能对应的转成 AjExcelChart，
 *    转不了的、以及其他组件模板数据（__templateMetadata）后端不展开、不导出，导入时去掉并逐项列入未导入项；
 *    解析出的工作簿在 AJ 里不能正常保存时（同工作台保存前的 checkContract）拒绝导入。两种方式都不自动换另一种方式
 */
import * as DocumentApi from '@/api/report/ajreport/document'
import { AJ_REPORT_TYPE } from '../../../utils/constants'
import type { UniverSheetsIo } from './univerRuntime'
import { checkContract, summarizeContract } from './univerWorkbench'
import { parseSnapshot } from './viewConfig'
import { fromNativeCharts, toEncodableSnapshot, type NativeSheetChart } from './xlsxNative'

/** 处理方式 */
export const XLSX_IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const
export type XlsxIoMode = (typeof XLSX_IO_MODE)[keyof typeof XLSX_IO_MODE]

/** 处理方式的显示名 */
export const xlsxIoModeLabel = (mode: XlsxIoMode) =>
  mode === XLSX_IO_MODE.BROWSER ? '浏览器处理' : '服务端处理'

/** 报表内容（快照 JSON）的上限，同后端 AjDocumentExcelHandler.CONTENT_MAX_BYTES：超过时保存不了，导入时就拒绝 */
const CONTENT_MAX_BYTES = 16_777_215

/** 组件模板数据：编解码把原生图表等放在快照顶层的 __templateMetadata，或同名插件资源里 */
const TEMPLATE_METADATA_KEY = '__templateMetadata'
const TEMPLATE_METADATA_RESOURCE = 'SHEET_TEMPLATE_METADATA_PLUGIN'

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
  const result = await DocumentApi.importDocument(AJ_REPORT_TYPE.EXCEL, file)
  const snapshot = parseSnapshot(result.content)
  if (!snapshot?.sheetOrder?.length) {
    throw new Error('读取 Excel 文件内容失败，目前不支持 xls 文件')
  }
  assertContract(snapshot)
  return { snapshot, warnings: [] }
}

/**
 * 去掉编解码带出的组件模板数据（__templateMetadata 及同名插件资源）：AJ 后端不展开、不导出，留着只在设计器里显示，
 * 预览、导出里没有。其中的原生图表能对应的转成 AjExcelChart（见 xlsxNative.ts 的 fromNativeCharts）。返回未导入项的说明
 */
const dropTemplateMetadata = (snapshot: Record<string, any>): string[] => {
  const parts: Record<string, any>[] = []
  if (snapshot[TEMPLATE_METADATA_KEY] && typeof snapshot[TEMPLATE_METADATA_KEY] === 'object') {
    parts.push(snapshot[TEMPLATE_METADATA_KEY])
  }
  delete snapshot[TEMPLATE_METADATA_KEY]
  if (Array.isArray(snapshot.resources)) {
    snapshot.resources = snapshot.resources.filter((item: any) => {
      if (item?.name !== TEMPLATE_METADATA_RESOURCE) return true
      try {
        const data = JSON.parse(item.data || '{}')
        if (data && typeof data === 'object') parts.push(data)
      } catch {
        parts.push({ unreadable: true })
      }
      return false
    })
  }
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
  io: UniverSheetsIo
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
  return { snapshot, warnings }
}

/**
 * 浏览器处理导出：把查看器的预览快照（完整工作簿，不是分页、收起空白后的显示用快照）转成通用编码器能原样编码的快照后编码，
 * 不请求后台；有 AJ 图表转不了原生图表时抛错，列出原因（见 xlsxNative.ts 的 toEncodableSnapshot）
 */
export const exportXlsxInBrowser = (
  preview: Record<string, any>,
  io: UniverSheetsIo
): Uint8Array<ArrayBuffer> => io.encodeXlsx(toEncodableSnapshot(preview))
