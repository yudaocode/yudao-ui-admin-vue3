/**
 * 报表组件运行时（Univer + yudao-univer）的地址解析与按入口加载（上游跟进 AF.24，yudao-univer 接入 Y2）。
 *
 * 运行时是通用资源包 @yudaocode/univer-runtime-bundle 的 browser/ 目录（锁定版本的 Univer 开源包加 yudao-univer 源码打成的外置 ESM），
 * 不随前端发布，也不进前端的 dist；地址通过构建变量 VITE_AJREPORT_UNIVER_BASE_URL 配置（只有这一个地址，默认见 .env）：
 * 公共 CDN 的 npm 路径，或部署方把同一制品的 browser/ 目录原样放到自己的静态服务器、内网目录。AJ 合同（占位符、快照格式、
 * 界面裁剪、命令拦截、PDF 校验等）由宿主挂载时传入，见 excel/components/univer-workbench.ts、word/components/univer-docs-workbench.ts、pdf/components/univer-pdfs.ts。
 * 资源包的入口：sheets（Excel 经典设计器、查看器、匿名分享）、docs（Word 经典设计器、查看器、匿名分享）、
 * sheets-workbench、docs-workbench（Excel、Word 设计器工作台，只在设计器页面加载），
 * PDF 套打的 pdf（查看器、匿名分享）、pdf-workbench（设计器），都按 mountPdf 挂载、模式不同；
 * 所有入口在同一个版本目录、同一份清单里，打开对应页面时才下载，同一页面每个入口只加载一次。
 * 1. 资源包目录里有 manifest.json（包名、版本、加载器、各入口的接口版本与浏览器 IO 能力、各文件的完整性摘要）、加载器 index.js、
 *    各入口的脚本与样式和 chunks/；清单的包名须为 @yudaocode/univer-runtime-bundle（地址要指向该包 1.6.210 及以上的 browser/ 目录）；
 * 2. 清单每个页面只读一次（不走缓存），所有入口共用；加载器按清单摘要校验（SRI）后导入，并直接复用这份清单：
 *    清单与加载器的版本、入口的接口版本、入口脚本与样式的完整性、入口 RUNTIME 都由加载器校验，工作台样式也由它按引用计数释放；
 *    入口再按带内容哈希的文件名加载分块，浏览器不逐个校验分块；
 * 3. 资源服务器与管理后台不同源时，要对整个目录返回 Access-Control-Allow-Origin（* 或管理后台的源）；
 * 4. 宿主页面如果自己设置了 CSP，要在 script-src、style-src、connect-src 里放行资源服务器的源；不需要 unsafe-eval。
 */

export const UNIVER_RUNTIME_PACKAGE = '@yudaocode/univer-runtime-bundle' // 通用资源包的包名（清单的 name）：只接受这个制品，版本与部署地址不限

export const UNIVER_BASE_URL_MISSING =
  '未配置报表组件（Univer）的资源地址：请部署方把资源包放到静态服务器或 CDN，设置 VITE_AJREPORT_UNIVER_BASE_URL 后重新构建前端' // 未配置资源地址时的提示

/** 资源包的入口：sheets、docs、pdf 给 Excel、Word 的经典设计器与 Excel、Word、PDF 的只读查看；*-workbench 给设计器工作台 */
export type UniverEntryName =
  'sheets' | 'docs' | 'sheets-workbench' | 'docs-workbench' | 'pdf' | 'pdf-workbench'

export const UNIVER_RUNTIME_API: Record<UniverEntryName, number> = {
  sheets: 3,
  docs: 1,
  'sheets-workbench': 2,
  'docs-workbench': 1,
  pdf: 1,
  'pdf-workbench': 1
} // 前端按这些接口版本调用各入口；清单里入口的 api 不一致时拒绝加载，提示更换资源包

const ENTRY_LABELS: Record<UniverEntryName, string> = {
  sheets: 'Excel 表格组件',
  docs: 'Word 文档组件',
  'sheets-workbench': 'Excel 设计器工作台',
  'docs-workbench': 'Word 设计器工作台',
  pdf: 'PDF 报表组件',
  'pdf-workbench': 'PDF 报表设计器工作台'
} // 入口的显示名，用于提示

/** 浏览器处理能力：宿主开放、且清单声明支持的格式为 true，宿主据此决定菜单里是否出现「浏览器处理」（见 getUniverIoCapabilities） */
export interface UniverIoCapabilities {
  xlsxExport?: boolean
  xlsxImport?: boolean
  docxExport?: boolean
  docxImport?: boolean
  pdfExport?: boolean
  pdfImport?: boolean
}

/** 资源包清单（manifest.json） */
export interface UniverManifest {
  name: string
  version: string
  univer: string
  loader?: string
  entries: Record<string, { api: number; entry: string; style: string; io?: UniverIoCapabilities }>
  files: Record<string, { size: number; integrity: string }>
}

/** 图表设置：沿用原图表插件（chartmix）的结构，后端的展开、取数、导出都按它处理，见后端 AjExcelChartUtil */
export interface AjExcelChart {
  chart_id: string
  chartOptions: Record<string, any>
  [key: string]: any
}

/** 单元格信息 */
export interface UniverCellInfo {
  sheetId: string
  row: number
  column: number
  value: any
  formula: string
  custom: Record<string, any>
  merged: boolean
}

/** 宿主在图表容器里画图后返回的句柄 */
export interface UniverChartInstance {
  update?: (chart: AjExcelChart) => void
  dispose?: () => void
}

/** mountWorkbook 的选项；后半部分是宿主传入的 AJ 合同选项（取值见 excel/components/univer-workbench.ts） */
export interface UniverMountOptions {
  mode?: 'edit' | 'view'
  hideHeaders?: boolean
  renderChart?: (
    element: HTMLElement,
    chart: AjExcelChart,
    context: { mode: 'edit' | 'view'; chartId: string; sheetId?: string }
  ) => UniverChartInstance | void
  onSelection?: (cell: UniverCellInfo) => void
  onDrop?: (cell: { row: number; column: number; sheetId: string }) => void
  cellMetaLayout?: 'nested' | 'flat' // 单元格属性的写法：'flat' 只写顶层 expand、group、hideIf、auto，不写 yudaoMeta；默认 'nested'
  placeholderSyntax?: 'dollar' | 'hash' // 绑定、拖入字段生成的占位符：'hash' 为 #{数据集.字段}；默认 'dollar'
  implicitExpand?: 'none' | 'v' // 没设 expand 的普通占位符默认的扩展方向与角标：'v' 纵向；默认 'none'
  chartComponentKey?: string // 图表的浮动组件键，与存量快照、后端 AjUniverSnapshotUtil 一致
  prepareSnapshot?: (
    snapshot: Record<string, any>,
    context: { mode: 'edit' | 'view' }
  ) => Record<string, any> // 挂载前处理快照（在副本上改，返回要挂载的快照）
  transformSavedSnapshot?: (snapshot: Record<string, any>) => Record<string, any> // 保存时处理快照（在副本上改，返回要保存的快照）
}

/** mountWorkbook 返回的句柄 */
export interface UniverHandle {
  save: () => Record<string, any>
  endEditing: () => Promise<void>
  dispose: () => void
  getActiveCell: () => UniverCellInfo | null
  setCellValue: (row: number, column: number, value: any) => void
  setCellCustom: (row: number, column: number, patch: Record<string, any>) => void
  getSelectionRange: () => {
    sheetId: string
    row: [number, number]
    column: [number, number]
  } | null
  getRangeValues: (
    sheetId: string,
    range: { row: [number, number]; column: [number, number] }
  ) => { v: any; m: string }[][]
  listCharts: () => {
    id: string
    sheetId: string
    chart: AjExcelChart
    box: Record<string, number>
  }[]
  addChart: (
    chart: AjExcelChart,
    box: { left: number; top: number; width: number; height: number }
  ) => string | null
  updateChart: (id: string, chart: AjExcelChart) => boolean
  removeChart: (id: string) => boolean
}

/** 浏览器 XLSX 导入的丢失项，同 yudao-univer 的 IXlsxImportWarning */
export interface UniverXlsxImportWarning {
  code: string
  message: string
  count?: number
}

/** 浏览器 XLSX 导出的警告（没有保留或已降级的内容），同 yudao-univer 的 IXlsxExportWarning */
export interface UniverXlsxExportWarning {
  code: string
  message: string
  count: number
  ref?: string
}

/**
 * sheets、sheets-workbench 入口的浏览器编解码（资源包的 io，两个入口相同）。
 * 导出用 encodeXlsxWithReport（文件照常生成，同时返回结构化警告），导入用 decodeXlsx，见 loadUniverSheetsIo
 */
export interface UniverSheetsIo {
  encodeXlsxWithReport: (
    snapshot: Record<string, any>
  ) => Promise<{ bytes: Uint8Array<ArrayBuffer>; warnings: UniverXlsxExportWarning[] }>
  decodeXlsx: (
    bytes: Uint8Array,
    name?: string
  ) => Promise<{ snapshot: Record<string, any>; warnings: UniverXlsxImportWarning[] }>
}

/** sheets 入口的运行时模块（资源包的 sheets.js） */
export interface UniverRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  createEmptySnapshot: () => Record<string, any>
  mountWorkbook: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: UniverMountOptions
  ) => Promise<UniverHandle>
  io?: UniverSheetsIo
}

/** 把资源地址规整成以 / 结尾的绝对地址；未配置或不是 http(s) 地址时抛错 */
export const resolveUniverBaseUrl = (): string => {
  const raw = (import.meta.env.VITE_AJREPORT_UNIVER_BASE_URL || '').trim()
  if (!raw) {
    throw new Error(UNIVER_BASE_URL_MISSING)
  }
  let url: URL
  try {
    url = new URL(raw.endsWith('/') ? raw : raw + '/', window.location.href)
  } catch {
    throw new Error(`报表组件的资源地址不合法：${raw}`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`报表组件的资源地址必须是 http 或 https 地址：${raw}`)
  }
  url.search = ''
  url.hash = ''
  return url.href
}

/** 加载器（资源包的 index.js，由 createBrowserLoader 创建）里宿主用到的部分 */
interface UniverBrowserLoader {
  loadEntry: <T>(name: UniverEntryName, options?: { loadStyle?: boolean }) => Promise<T>
  acquireEntryStyle: (name: UniverEntryName) => Promise<() => void>
}

/** 清单与加载器：同一页面各只加载一次；失败后清掉，下次进入可以重试（加载器重试时复用已读到的清单） */
let manifestLoading: Promise<UniverManifest> | null = null
let loaderLoading: Promise<UniverBrowserLoader> | null = null
let loaderRetry = 0 // 加载器取回或导入失败的次数，重试时作为 __retry 参数

/** 以 modulepreload 取回脚本并按摘要校验，随后的 import() 复用这次取回的内容；重试时同一地址不重复挂 */
const preloadModule = (href: string, integrity: string) =>
  new Promise<void>((resolve, reject) => {
    document.head
      .querySelectorAll<HTMLLinkElement>('link[data-aj-univer="modulepreload"]')
      .forEach((item) => item.href === href && item.remove())
    const link = document.createElement('link')
    link.rel = 'modulepreload'
    link.href = href
    link.integrity = integrity
    link.crossOrigin = 'anonymous'
    link.dataset.ajUniver = 'modulepreload'
    link.onload = () => resolve()
    link.onerror = () => {
      link.remove()
      reject(new Error(`资源加载失败（可能是文件缺失、跨域未放行或完整性校验未通过）：${href}`))
    }
    document.head.appendChild(link)
  })

/** 清单：版本、各入口的接口版本与完整性摘要；不缓存地读取，换资源包后刷新页面即生效 */
const fetchManifest = async (baseUrl: string): Promise<UniverManifest> => {
  let manifest: UniverManifest
  try {
    const response = await fetch(baseUrl + 'manifest.json', {
      cache: 'no-cache',
      credentials: 'omit'
    })
    if (!response.ok) {
      throw new Error('HTTP ' + response.status)
    }
    manifest = await response.json()
  } catch (error) {
    throw new Error(
      `报表组件的资源清单加载失败（${baseUrl}manifest.json）：${(error as Error).message}`
    )
  }
  if (manifest?.name !== UNIVER_RUNTIME_PACKAGE) {
    throw new Error(
      `报表组件的资源包不是 ${UNIVER_RUNTIME_PACKAGE}（清单的包名为 ${manifest?.name || '空'}），` +
        `请把 VITE_AJREPORT_UNIVER_BASE_URL 指向该包的 browser/ 目录`
    )
  }
  return manifest
}

/** 读资源包清单（每个页面只读一次，所有入口共用；失败后清掉，下次可以重试） */
export const loadUniverManifest = (): Promise<UniverManifest> => loadManifest()

const loadManifest = (): Promise<UniverManifest> => {
  if (!manifestLoading) {
    manifestLoading = (async () => fetchManifest(resolveUniverBaseUrl()))().catch((error) => {
      manifestLoading = null
      throw error
    })
  }
  return manifestLoading
}

/**
 * 加载器：按清单的 loader 与摘要校验后导入，并用同一份清单创建（不再读第二次），清单与加载器的版本由加载器核对。
 * 1.6.210 起加载器才导出 resolveBrowserManifest、能复用宿主读到的清单；更早的自托管资源包提示更换
 */
const loadLoader = (): Promise<UniverBrowserLoader> => {
  loaderLoading ??= (async () => {
    const manifest = await loadManifest()
    const baseUrl = resolveUniverBaseUrl()
    const { loader = '' } = manifest
    const unsupported = new Error(
      `资源包 ${manifest.version || ''} 过旧或清单缺少加载器的完整性摘要，请更换 1.6.210 及以上的资源包`
    )
    const integrity = manifest.files?.[loader]?.integrity
    // 加载器须是 browser/ 目录下的脚本文件（如 index.js），不带参数
    const url = new URL(loader, baseUrl)
    if (!integrity || !url.href.startsWith(baseUrl) || url.search || url.hash) {
      throw unsupported
    }
    // 取回或导入失败后，浏览器在本页缓存这次失败：重试时带上递增的 __retry 参数，按同一摘要重新取
    if (loaderRetry) {
      url.searchParams.set('__retry', String(loaderRetry))
    }
    let bootstrap: any
    try {
      await preloadModule(url.href, integrity)
      bootstrap = await import(/* @vite-ignore */ url.href)
    } catch (error) {
      loaderRetry++
      throw error
    }
    if (typeof bootstrap.resolveBrowserManifest !== 'function') {
      throw unsupported
    }
    return bootstrap.createBrowserLoader(baseUrl, {
      manifest,
      expectedVersion: manifest.version,
      expectedApis: UNIVER_RUNTIME_API
    })
  })().catch((error) => {
    loaderLoading = null
    throw error
  })
  return loaderLoading
}

/**
 * 资源包里这个入口能否用（不加载入口脚本）：PDF 设计器打开前据此提示资源包问题。
 * 不能用（含没有配置资源地址、清单读不到、不是通用资源包、资源包过旧、没有入口或接口版本不一致）时返回原因
 */
export const checkUniverEntry = async (
  name: UniverEntryName
): Promise<{ available: boolean; reason: string }> => {
  try {
    await loadLoader()
    const { version, entries } = await loadManifest()
    const api = entries?.[name]?.api
    if (api === UNIVER_RUNTIME_API[name]) {
      return {
        available: true,
        reason: ''
      }
    }
    return {
      available: false,
      reason:
        api === undefined
          ? `资源包 ${version} 没有 ${name} 入口`
          : `资源包 ${version} 的 ${name} 入口接口版本 ${api}，前端需要 ${UNIVER_RUNTIME_API[name]}，请更换对应版本的资源包`
    }
  } catch (error) {
    return {
      available: false,
      reason: (error as Error).message
    }
  }
}

/** 失败时在加载器报出的原因前加上组件名 */
const withLabel = <T>(name: UniverEntryName, task: Promise<T>): Promise<T> =>
  task.catch((error) => {
    throw new Error(`${ENTRY_LABELS[name]}加载失败：${(error as Error).message}`)
  })

/**
 * 挂上入口的样式（带完整性校验），返回释放函数（可重复调用，只释放自己这一份）。sheets、docs 入口加载时已挂上（一直保留）；
 * 工作台入口的样式由设计器挂上、离开页面时释放，加载器按引用计数在最后一个使用者释放后移除；挂载失败不占引用
 */
export const attachUniverEntryStyle = (name: UniverEntryName): Promise<() => void> =>
  withLabel(
    name,
    loadLoader().then((loader) => loader.acquireEntryStyle(name))
  )

/**
 * 按入口名加载运行时；同一入口的并发调用由加载器共用同一次加载，失败后可以重试。
 * withStyle 为 false 时不挂样式（工作台入口：由设计器用 attachUniverEntryStyle 挂上、离开时移除）
 */
export const loadUniverEntry = <T>(
  name: UniverEntryName,
  check: (module: any) => boolean,
  options: { withStyle?: boolean } = {}
): Promise<T> =>
  withLabel(
    name,
    loadLoader()
      .then((loader) => loader.loadEntry<T>(name, { loadStyle: options.withStyle !== false }))
      .then((runtime) => {
        if (!check(runtime)) {
          throw new Error('入口脚本缺少前端需要的接口，请检查资源包是否完整')
        }
        return runtime
      })
  )

/** 加载 Excel 的 sheets 入口 */
export const loadUniverRuntime = (): Promise<UniverRuntime> =>
  loadUniverEntry<UniverRuntime>('sheets', (runtime) => typeof runtime.mountWorkbook === 'function')

/**
 * 宿主开放的浏览器处理能力：资源包清单声明的是引擎自身的编解码能力（如 sheets 的 xlsxExport、csvExport、pdfExport），
 * 是否开放由宿主决定
 */
const AJ_UNIVER_IO_POLICY: Record<UniverEntryName, UniverIoCapabilities> = {
  sheets: { xlsxExport: true, xlsxImport: true },
  'sheets-workbench': { xlsxImport: true },
  docs: { docxExport: true, docxImport: true },
  'docs-workbench': { docxExport: true, docxImport: true },
  pdf: { pdfExport: true },
  'pdf-workbench': { pdfExport: true, pdfImport: true }
}

/**
 * 入口的浏览器处理能力：宿主开放、且资源包清单也声明支持的才为 true；
 * 清单加载失败或没有声明时都按不支持处理，菜单里只保留服务端
 */
export const getUniverIoCapabilities = async (
  name: UniverEntryName
): Promise<UniverIoCapabilities> => {
  let declared: UniverIoCapabilities
  try {
    declared = (await loadManifest()).entries?.[name]?.io ?? {}
  } catch {
    return {}
  }
  const allowed = AJ_UNIVER_IO_POLICY[name] ?? {}
  return Object.fromEntries(
    (Object.keys(allowed) as (keyof UniverIoCapabilities)[])
      .filter((key) => allowed[key] && declared[key] === true)
      .map((key) => [key, true])
  ) as UniverIoCapabilities
}

/**
 * 加载 sheets 或 sheets-workbench 入口的浏览器编解码；入口已加载时直接复用（工作台入口不挂样式，由设计器挂）。
 * method 是这次要用的方法（导入 decodeXlsx、导出 encodeXlsxWithReport），只按它判断，缺另一个不影响；缺少时抛错
 */
export const loadUniverSheetsIo = async <K extends keyof UniverSheetsIo>(
  name: 'sheets' | 'sheets-workbench',
  method: K
): Promise<Pick<UniverSheetsIo, K>> => {
  const runtime = await loadUniverEntry<{ io?: Partial<UniverSheetsIo> }>(
    name,
    (module) => !!module.io && typeof module.io === 'object',
    { withStyle: name === 'sheets' }
  )
  if (typeof runtime.io?.[method] !== 'function') {
    throw new Error(`资源包的 ${name} 入口没有浏览器编解码方法 io.${method}，请更换资源包`)
  }
  return runtime.io as Pick<UniverSheetsIo, K>
}

/**
 * 查看器能否开放浏览器 xlsx 导出：宿主与清单都开放 xlsxExport，且 sheets 入口实际提供 io.encodeXlsxWithReport。
 * 只按实际方法判断、不看版本号；没有该方法的资源包不开放（不改用不报告丢失项的编码），入口加载失败时同样不开放
 */
export const canExportXlsxInBrowser = async (): Promise<boolean> => {
  if (!(await getUniverIoCapabilities('sheets')).xlsxExport) {
    return false
  }
  try {
    await loadUniverSheetsIo('sheets', 'encodeXlsxWithReport')
    return true
  } catch {
    return false
  }
}
