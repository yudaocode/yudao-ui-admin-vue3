/**
 * PDF 套打运行时（资源包的 pdf、pdf-workbench 入口）的类型、加载与快照处理。
 *
 * 两个入口与 sheets、docs 在同一个资源包、同一份清单里，地址同样是 VITE_AJREPORT_UNIVER_BASE_URL；清单、完整性校验、
 * 入口的版本与接口版本校验都由共用的 excel/components/univerRuntime.ts 做，本文件只声明入口接口：
 * 1. 两个入口都导出 RUNTIME、mountPdf 与浏览器编解码 io（接口说明见资源包 src/pdf-workbench.js、src/pdf-core.js），
 *    设计器用 pdf-workbench 入口的 workbench 模式（组件原生的左栏、画布、右侧属性面板）；
 * 2. 查看器、匿名分享显示服务端同次预览生成的 PDF（预览返回的 pdfData），不挂载组件；
 *    后台的「浏览器处理」导出只用 pdf 入口的 io.encodePdf 编码同次预览的已填快照（不挂样式，没有界面）；
 * 3. pdf-workbench 的样式只在设计器页面上，离开时释放（同 docs-workbench）；
 * 4. 字段树：宿主按 { code, name, fields: [字段名] } 传给 mountPdf 的 datasets、handle.setDatasets（入口写到 metadata.datasets，不进撤销栈）；
 *    入口没有 setDatasets 时退回在快照 metadata.datasets 里注入，保存前都去掉（不写进模板），见 withHostDatasets、stripHostMetadata。
 */
import {
  attachUniverEntryStyle,
  checkUniverEntry,
  getUniverIoCapabilities,
  loadUniverEntry,
  type UniverIoCapabilities
} from '../../excel/components/univerRuntime'

/** PDF 的文件类型 */
export const PDF_MIME_TYPE = 'application/pdf'

/** 查看器入口名 */
export const UNIVER_PDF_ENTRY = 'pdf' as const
/** 设计器工作台入口名 */
export const UNIVER_PDF_WORKBENCH_ENTRY = 'pdf-workbench' as const

/** PDF 快照（yudao-univer 的 IPdfUnitData），宿主只读写 metadata，其余原样保存 */
export type AjPdfSnapshot = Record<string, any>

/** 挂载模式：workbench 设计器、view 只读查看 */
export type AjPdfMountMode = 'workbench' | 'view'

/** 处理方式：browser 由资源包在本地处理，server 由宿主调后端 */
export type AjPdfIoTarget = 'auto' | 'browser' | 'server'

/**
 * 字段树里的数据集（同 yudao-univer 的 IPdfDatasetSchema），组件把字段键写到元素的 bindingField，与后端 AjPdfSnapshotFiller 的路径约定一致：
 * text 字段键为「数据集编码.字段」，取第一行的值；table 字段键为数据集编码，取全部行、按列的 field 取值。
 * 不提供 qrcode、barcode：服务端导出不支持，会报错
 */
export interface AjPdfDatasetSchema {
  code: string
  name: string
  fields: (
    | { key: string; label: string; type: 'text' }
    | { key: string; label: string; type: 'table'; columns: { field: string; header: string }[] }
  )[]
}

/** 宿主形状的数据集（同 Word 工作台）：入口转成字段树，字段键为「数据集编码.字段」 */
export interface AjPdfHostDataset {
  code: string
  name?: string
  fields: string[]
}

/** mountPdf 的选项（同资源包 pdf-workbench.js 的 mountPdf，宿主只用到这些） */
export interface AjPdfMountOptions {
  mode?: AjPdfMountMode
  snapshot?: AjPdfSnapshot
  /** 左栏字段树的数据集 */
  datasets?: AjPdfHostDataset[]
  locale?: 'zh-CN' | 'en-US'
  /** 合同范围：开放的元素类型、图形类型；不传的项用入口默认（AJ_PDF_SCOPE） */
  scope?: { elementTypes?: string[]; shapeTypes?: string[] }
  /** 只在调用 handle.save() 时回调（入口没有保存快捷键）；宿主保存走自己的工具栏，不调用 handle.save() */
  onSave?: (snapshot: AjPdfSnapshot) => Promise<void> | void
  /** 组件自带的、不在 AJ 合同里的能力被拦截时回调（显示原因） */
  onBlocked?: (blocked: { commandId: string; reason: string }) => void
  /** 需要告知用户的结果（如浏览器解析去掉了脚本、页数变化） */
  onNotice?: (text: string) => void
}

/** mountPdf 返回的句柄（同 runtime-bundle 的 IDesignerHandle） */
export interface AjPdfHandle {
  readonly type: 'pdf'
  readonly unitId: string
  getSnapshot: () => AjPdfSnapshot
  loadSnapshot: (snapshot: AjPdfSnapshot) => Promise<void>
  setMode: (mode: AjPdfMountMode) => Promise<void>
  exportFile: (options?: {
    target?: AjPdfIoTarget
    data?: Record<string, unknown>
  }) => Promise<Uint8Array | string>
  /**
   * 组件原生的导入是「原位换底图」（保留已有元素，解析失败时退回 A4 空白页），与服务端导入的干净快照不一致，
   * 设计器不用它，浏览器导入改走 runtime.io.decodePdf + buildImportedSnapshot
   */
  importFile: (file: File, options?: { target?: AjPdfIoTarget }) => Promise<AjPdfSnapshot>
  /**
   * 更新左栏字段树：入口只改 metadata.datasets，不进撤销栈（pdfs.mutation.update-unit-props）。
   * 资源包没有提供时设计器退回 loadSnapshot（会产生一条撤销记录）
   */
  setDatasets?: (datasets: AjPdfHostDataset[]) => void | Promise<void>
  save: () => Promise<void>
  dispose: () => void
}

/** 浏览器严格解析的结果（同资源包 pdf-core.js 的 decodePdf）：只有底图与页尺寸，不含元素 */
export interface AjPdfDecodeResult {
  outcome: {
    sourceDocumentRef: {
      id?: string
      fileName?: string
      mimeType: string
      dataUri: string
      pageCount?: number
    }
    pageSizes: { width: number; height: number; preset?: string }[]
  }
  warnings: string[]
}

/** pdf、pdf-workbench 入口的运行时模块 */
export interface UniverPdfRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  /** 默认合同范围：浏览器能生成的元素类型（不含表格）与图形类型 */
  AJ_PDF_SCOPE?: { elementTypes: readonly string[]; shapeTypes: readonly string[] }
  mountPdf: (
    container: HTMLElement,
    options?: AjPdfMountOptions
  ) => AjPdfHandle | Promise<AjPdfHandle>
  /**
   * 浏览器编解码（资源包 pdf-core.js 的 io，两个入口都导出）：
   * decodePdf 对非 PDF、损坏、加密、页面带旋转或裁剪框的文件直接报错，去掉脚本等活动内容并在 warnings 里列出，不会像组件原生导入那样退回 A4；
   * encodePdf 按 AJ 合同生成 PDF，范围外的内容（如表格）整体报错，不静默跳过
   */
  io?: {
    decodePdf?: (input: Uint8Array | File, fileName?: string) => Promise<AjPdfDecodeResult>
    encodePdf?: (snapshot: AjPdfSnapshot) => Promise<Uint8Array>
  }
}

const isPdfRuntime = (runtime: any) => typeof runtime.mountPdf === 'function'

/** 加载查看入口（只用它的 io.encodePdf，不挂样式）；同一页面只加载一次 */
export const loadUniverPdfRuntime = (): Promise<UniverPdfRuntime> =>
  loadUniverEntry<UniverPdfRuntime>(UNIVER_PDF_ENTRY, isPdfRuntime, { withStyle: false })

/** 加载设计器工作台入口（不挂样式，样式见 attachPdfWorkbenchStyle）；并发调用共用同一次加载 */
export const loadUniverPdfWorkbench = (): Promise<UniverPdfRuntime> =>
  loadUniverEntry<UniverPdfRuntime>(UNIVER_PDF_WORKBENCH_ENTRY, isPdfRuntime, {
    withStyle: false
  })

/** 资源包里有没有接口版本一致的工作台入口；不能用（含没有配置资源地址、清单读不到）时返回原因 */
export const checkPdfWorkbench = (): Promise<{ available: boolean; reason: string }> =>
  checkUniverEntry(UNIVER_PDF_WORKBENCH_ENTRY)

/** 挂上工作台样式，返回释放函数：设计器离开时调用（引用计数见 univerRuntime.ts） */
export const attachPdfWorkbenchStyle = (): Promise<() => void> =>
  attachUniverEntryStyle(UNIVER_PDF_WORKBENCH_ENTRY)

/** 入口声明的浏览器处理能力；未声明时只有服务端 */
export const getPdfIoCapabilities = (
  entry: typeof UNIVER_PDF_ENTRY | typeof UNIVER_PDF_WORKBENCH_ENTRY
): Promise<UniverIoCapabilities> => getUniverIoCapabilities(entry)

/** 解析 PDF 快照（JSON 字符串）；空内容返回 null，不是 PDF 快照时抛错 */
export const parsePdfSnapshot = (content?: string | null): AjPdfSnapshot | null => {
  if (!content) return null
  const snapshot = JSON.parse(content)
  if (
    !snapshot ||
    typeof snapshot !== 'object' ||
    snapshot.schema !== 'univer-pdf-unit' ||
    !snapshot.document
  ) {
    throw new Error('报表内容不是 PDF 套打快照')
  }
  return snapshot
}

/** 报表内容（content 列 mediumtext）的上限：JSON 的 UTF-8 字节数，同后端保存、导入的校验 */
export const AJ_PDF_CONTENT_MAX_BYTES = 16777215

/** 快照的 JSON 超过 content 列上限时报错（浏览器导入替换当前内容前检查；服务端导入由后端校验） */
export const assertContentSize = (snapshot: AjPdfSnapshot) => {
  const size = new TextEncoder().encode(JSON.stringify(snapshot)).length
  if (size > AJ_PDF_CONTENT_MAX_BYTES) {
    throw new Error(
      `导入后的内容有 ${size} 字节，超过报表内容上限 ${AJ_PDF_CONTENT_MAX_BYTES} 字节，无法保存`
    )
  }
}

/** 短随机编号，形如 pdf-xxxxxxxx（同后端导入） */
const randomId = (prefix: string) => {
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  return prefix + '-' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * 浏览器导入的干净快照：与后端 /report/aj/pdf/import 的结果同形（见 pdf-backend/contract.md §3.4），
 * 只有底图、页数与页尺寸，没有元素、资源与 metadata，替换整个模板；两种导入的结果一致
 */
export const buildImportedSnapshot = (
  decoded: AjPdfDecodeResult,
  fileName: string
): AjPdfSnapshot => {
  const { sourceDocumentRef, pageSizes } = decoded.outcome
  if (
    !sourceDocumentRef?.dataUri?.startsWith('data:application/pdf;base64,') ||
    !pageSizes?.length
  ) {
    throw new Error('浏览器解析结果没有底图或页面')
  }
  const pages: Record<string, any> = {}
  const pageOrder: string[] = []
  pageSizes.forEach((size, index) => {
    const id = randomId('page')
    pageOrder.push(id)
    pages[id] = {
      id,
      title: 'Page ' + (index + 1),
      sourcePageNumber: index + 1,
      pageSize: { width: size.width, height: size.height, preset: size.preset || 'CUSTOM' },
      backgroundColor: '#ffffff'
    }
  })
  return {
    schema: 'univer-pdf-unit',
    schemaVersion: 1,
    id: randomId('pdf'),
    rev: 1,
    name: fileName.replace(/\.pdf$/i, ''),
    sourceDocumentRef: {
      ...sourceDocumentRef,
      id: sourceDocumentRef.id || randomId('src'),
      fileName: sourceDocumentRef.fileName || fileName,
      pageCount: pageSizes.length
    },
    document: { pageSize: { ...pages[pageOrder[0]].pageSize }, pages, pageOrder },
    editState: {
      elementsByPage: Object.fromEntries(pageOrder.map((id) => [id, {}])),
      elementOrderByPage: Object.fromEntries(pageOrder.map((id) => [id, []]))
    },
    resourceBindings: {},
    metadata: {}
  }
}

/** 宿主注入到 metadata 的键：字段树、示例数据，不属于模板 */
const HOST_METADATA_KEYS = ['datasets', 'sampleData'] as const

/** 复制快照并把字段树写到 metadata.datasets，供组件左栏「数据集」页签使用 */
export const withHostDatasets = (
  snapshot: AjPdfSnapshot,
  datasets: AjPdfDatasetSchema[]
): AjPdfSnapshot => ({
  ...snapshot,
  metadata: { ...(snapshot.metadata ?? {}), datasets }
})

/** 记下快照自带（不是宿主注入）的 metadata.datasets、sampleData，保存时还原 */
export const pickBaselineMetadata = (snapshot: AjPdfSnapshot | null): Record<string, unknown> => {
  const baseline: Record<string, unknown> = {}
  for (const key of HOST_METADATA_KEYS) {
    if (snapshot?.metadata && key in snapshot.metadata) baseline[key] = snapshot.metadata[key]
  }
  return baseline
}

/**
 * 保存前去掉宿主注入的字段树、示例数据（还原快照自带的值）；metadata 因此变空时一并去掉
 */
export const stripHostMetadata = (
  snapshot: AjPdfSnapshot,
  baseline: Record<string, unknown>
): AjPdfSnapshot => {
  if (!snapshot.metadata) return snapshot
  const metadata: Record<string, unknown> = { ...snapshot.metadata }
  for (const key of HOST_METADATA_KEYS) {
    if (key in baseline) metadata[key] = baseline[key]
    else delete metadata[key]
  }
  const { metadata: _ignored, ...rest } = snapshot
  return Object.keys(metadata).length ? { ...rest, metadata } : rest
}

/** PDF 字节转 Blob：开头不是 %PDF- 时报错（如接口报错的 JSON），不当作 PDF 显示或下载 */
export const toPdfBlob = (bytes: Uint8Array, what: string): Blob => {
  const header = String.fromCharCode(...bytes.subarray(0, 5))
  if (header !== '%PDF-') throw new Error(`${what}不是 PDF 文件`)
  return new Blob([bytes as BlobPart], { type: PDF_MIME_TYPE })
}

/** 预览返回的 pdfData（服务端同次生成的 PDF，base64，不带 data: 前缀）转 Blob */
export const decodePdfData = (pdfData: string): Blob => {
  let binary: string
  try {
    binary = atob(pdfData)
  } catch {
    throw new Error('预览返回的 pdfData 不是 base64')
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return toPdfBlob(bytes, '预览返回的 pdfData ')
}
