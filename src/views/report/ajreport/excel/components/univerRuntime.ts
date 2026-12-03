/**
 * 报表组件运行时（Univer + yudao-univer）的地址解析与按入口加载（上游跟进 AF.24，yudao-univer 接入 Y2）。
 *
 * 运行时是通用资源包 @yudaocode/univer-runtime-bundle 的 browser/ 目录（锁定版本的 Univer 开源包加 yudao-univer 源码打成的外置 ESM），
 * 不随前端发布，也不进前端的 dist；地址通过构建变量 VITE_AJREPORT_UNIVER_BASE_URL 配置（只有这一个地址，默认见 .env）：
 * 公共 CDN 的 npm 路径，或部署方把同一制品的 browser/ 目录原样放到自己的静态服务器、内网目录。AJ 合同（占位符、快照格式、
 * 界面裁剪、命令拦截、PDF 校验等）由宿主挂载时传入，见 univerWorkbench.ts、word/components/univerDocsWorkbench.ts、pdf/components/univerPdfs.ts。
 * 资源包的入口：sheets（Excel 经典设计器、查看器、匿名分享）、docs（Word 经典设计器、查看器、匿名分享）、
 * sheets-workbench、docs-workbench（Excel、Word 设计器工作台，只在设计器页面加载），
 * PDF 套打的 pdf（查看器、匿名分享）、pdf-workbench（设计器），都按 mountPdf 挂载、模式不同；
 * 所有入口在同一个版本目录、同一份清单里，打开对应页面时才下载，同一页面每个入口只加载一次。
 * 1. 资源包目录里有 manifest.json（包名、版本、各入口的接口版本与浏览器 IO 能力、各文件的完整性摘要）、各入口的脚本与样式和 chunks/；
 *    清单的包名须为 @yudaocode/univer-runtime-bundle（地址要指向该包的 browser/ 目录）；
 * 2. 清单每个页面只读一次（不走缓存），所有入口共用；入口脚本与样式按清单里的摘要做完整性校验（SRI），
 *    入口脚本的 RUNTIME 要与清单的版本、入口名、接口版本一致；入口再按带内容哈希的文件名加载分块，浏览器不逐个校验分块；
 * 3. 资源服务器与管理后台不同源时，要对整个目录返回 Access-Control-Allow-Origin（* 或管理后台的源）；
 * 4. 宿主页面如果自己设置了 CSP，要在 script-src、style-src、connect-src 里放行资源服务器的源；不需要 unsafe-eval。
 */

/** 通用资源包的包名（清单的 name）：只接受这个制品，版本与部署地址不限 */
export const UNIVER_RUNTIME_PACKAGE = '@yudaocode/univer-runtime-bundle'

/** 未配置资源地址时的提示 */
export const UNIVER_BASE_URL_MISSING =
  '未配置报表组件（Univer）的资源地址：请部署方把资源包放到静态服务器或 CDN，设置 VITE_AJREPORT_UNIVER_BASE_URL 后重新构建前端'

/** 资源包的入口：sheets、docs、pdf 给 Excel、Word 的经典设计器与 Excel、Word、PDF 的只读查看；*-workbench 给设计器工作台 */
export type UniverEntryName =
  'sheets' | 'docs' | 'sheets-workbench' | 'docs-workbench' | 'pdf' | 'pdf-workbench'

/** 前端按这些接口版本调用各入口；清单里入口的 api 不一致时拒绝加载，提示更换资源包 */
export const UNIVER_RUNTIME_API: Record<UniverEntryName, number> = {
  sheets: 3,
  docs: 1,
  'sheets-workbench': 2,
  'docs-workbench': 1,
  pdf: 1,
  'pdf-workbench': 1
}

/** 入口的显示名，用于提示 */
const ENTRY_LABELS: Record<UniverEntryName, string> = {
  sheets: 'Excel 表格组件',
  docs: 'Word 文档组件',
  'sheets-workbench': 'Excel 设计器工作台',
  'docs-workbench': 'Word 设计器工作台',
  pdf: 'PDF 套打组件',
  'pdf-workbench': 'PDF 套打设计器工作台'
}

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

/** mountWorkbook 的选项；后半部分是宿主传入的 AJ 合同选项（取值见 univerWorkbench.ts） */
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
  /** 单元格属性的写法：'flat' 只写顶层 expand、group、hideIf、auto，不写 yudaoMeta；默认 'nested' */
  cellMetaLayout?: 'nested' | 'flat'
  /** 绑定、拖入字段生成的占位符：'hash' 为 #{数据集.字段}；默认 'dollar' */
  placeholderSyntax?: 'dollar' | 'hash'
  /** 没设 expand 的普通占位符默认的扩展方向与角标：'v' 纵向；默认 'none' */
  implicitExpand?: 'none' | 'v'
  /** 图表的浮动组件键，与存量快照、后端 AjUniverSnapshotUtil 一致 */
  chartComponentKey?: string
  /** 挂载前处理快照（在副本上改，返回要挂载的快照） */
  prepareSnapshot?: (
    snapshot: Record<string, any>,
    context: { mode: 'edit' | 'view' }
  ) => Record<string, any>
  /** 保存时处理快照（在副本上改，返回要保存的快照） */
  transformSavedSnapshot?: (snapshot: Record<string, any>) => Record<string, any>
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

/** sheets 入口的运行时模块（资源包的 sheets.js） */
export interface UniverRuntime {
  RUNTIME: { univer: string; version: string; api: number; entry: string }
  createEmptySnapshot: () => Record<string, any>
  mountWorkbook: (
    container: HTMLElement,
    snapshot: Record<string, any> | null,
    options?: UniverMountOptions
  ) => Promise<UniverHandle>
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

/** 清单与各入口：同一页面各只加载一次；失败后清掉，下次进入可以重试 */
let manifestLoading: Promise<UniverManifest> | null = null
const entryLoading: Partial<Record<UniverEntryName, Promise<any>>> = {}

const appendLink = (attributes: Record<string, string>) =>
  new Promise<HTMLLinkElement>((resolve, reject) => {
    // 上一次加载失败后重试：同一地址不重复挂
    document.head
      .querySelectorAll<HTMLLinkElement>(`link[data-aj-univer="${attributes.rel}"]`)
      .forEach(
        (item) => item.href === new URL(attributes.href, window.location.href).href && item.remove()
      )
    const link = document.createElement('link')
    for (const [name, value] of Object.entries(attributes)) {
      link.setAttribute(name, value)
    }
    link.dataset.ajUniver = attributes.rel
    link.onload = () => resolve(link)
    link.onerror = () => {
      link.remove()
      reject(
        new Error(
          `资源加载失败（可能是文件缺失、跨域未放行或完整性校验未通过）：${attributes.href}`
        )
      )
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
    if (!response.ok) throw new Error('HTTP ' + response.status)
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

type ManifestFile = UniverManifest['files'][string]
type UniverEntryDeclaration = {
  declared: UniverManifest['entries'][string]
  entry: ManifestFile
  style: ManifestFile
}

/** 清单里的入口：入口存在、接口版本与前端一致、入口脚本与样式都有完整性摘要；否则返回原因 */
const declareEntry = (
  manifest: UniverManifest,
  name: UniverEntryName
): UniverEntryDeclaration | { reason: string } => {
  const declared = manifest.entries?.[name]
  if (!declared) {
    return { reason: `资源包 ${manifest.version || ''} 没有 ${name} 入口` }
  }
  if (declared.api !== UNIVER_RUNTIME_API[name]) {
    return {
      reason: `资源包 ${manifest.version || ''} 的 ${name} 入口接口版本 ${declared.api}，前端需要 ${UNIVER_RUNTIME_API[name]}`
    }
  }
  const entry = manifest.files?.[declared.entry]
  const style = manifest.files?.[declared.style]
  if (!entry?.integrity || !style?.integrity) {
    return {
      reason: `资源包 ${manifest.version || ''} 的清单不完整：${name} 入口缺少脚本或样式的完整性摘要`
    }
  }
  return { declared, entry, style }
}

/**
 * 资源包里这个入口能否用（不加载入口脚本）：PDF 设计器打开前据此提示资源包问题。
 * 不能用（含没有配置资源地址、清单读不到、不是通用资源包）时返回原因
 */
export const checkUniverEntry = async (
  name: UniverEntryName
): Promise<{ available: boolean; reason: string }> => {
  try {
    const result = declareEntry(await loadManifest(), name)
    return 'reason' in result
      ? { available: false, reason: result.reason }
      : { available: true, reason: '' }
  } catch (error) {
    return { available: false, reason: (error as Error).message }
  }
}

/** 已声明的入口；不能用时抛错（提示更换资源包） */
const requireEntry = async (name: UniverEntryName) => {
  const manifest = await loadManifest()
  const result = declareEntry(manifest, name)
  if ('reason' in result) {
    // 清单里没有这个入口，或接口版本不一致时拒绝，不半加载
    throw new Error(
      `${ENTRY_LABELS[name]}的资源包与前端不匹配：${result.reason}，请更换对应版本的资源包`
    )
  }
  return { manifest, ...result }
}

// 各入口样式的引用计数：同时在用的页面共用一个 <link>（挂载中的也共用，不重复挂、不互删），最后一个释放时移除；失败后清掉，下次重新挂
const styleLeases: Partial<
  Record<UniverEntryName, { users: number; attaching: Promise<HTMLLinkElement> }>
> = {}

const appendEntryStyle = async (name: UniverEntryName) => {
  const baseUrl = resolveUniverBaseUrl()
  const { declared, style } = await requireEntry(name)
  return appendLink({
    rel: 'stylesheet',
    href: baseUrl + declared.style,
    integrity: style.integrity,
    crossorigin: 'anonymous'
  })
}

/**
 * 挂上入口的样式（带完整性校验），返回释放函数（可重复调用，只释放自己这一份）。sheets、docs 入口加载时已挂上（不释放，一直保留）；
 * 工作台入口的样式由设计器挂上、离开页面时释放，最后一个使用者释放后移除，不留在其他页面上
 */
export const attachUniverEntryStyle = async (name: UniverEntryName): Promise<() => void> => {
  const lease = (styleLeases[name] ??= { users: 0, attaching: appendEntryStyle(name) })
  lease.users++
  let released = false
  const release = () => {
    if (released) return
    released = true
    if (--lease.users > 0) return
    if (styleLeases[name] === lease) delete styleLeases[name]
    lease.attaching.then(
      (link) => link.remove(),
      () => undefined
    )
  }
  try {
    await lease.attaching
  } catch (error) {
    if (styleLeases[name] === lease) delete styleLeases[name]
    release()
    throw error
  }
  return release
}

const load = async (name: UniverEntryName, check: (module: any) => boolean, withStyle: boolean) => {
  const label = ENTRY_LABELS[name]
  const baseUrl = resolveUniverBaseUrl()
  const { manifest, declared, entry } = await requireEntry(name)
  // 样式、入口脚本：带完整性校验。入口先以 modulepreload 取回并校验，import() 复用这次取回的内容
  if (withStyle) await attachUniverEntryStyle(name)
  await appendLink({
    rel: 'modulepreload',
    href: baseUrl + declared.entry,
    integrity: entry.integrity,
    crossorigin: 'anonymous'
  })
  const runtime = await import(/* @vite-ignore */ baseUrl + declared.entry)
  if (
    runtime.RUNTIME?.api !== UNIVER_RUNTIME_API[name] ||
    runtime.RUNTIME?.entry !== name ||
    runtime.RUNTIME?.version !== manifest.version ||
    !check(runtime)
  ) {
    throw new Error(`${label}的入口脚本与清单不一致，请检查资源包是否完整`)
  }
  return runtime
}

/**
 * 按入口名加载运行时；同一入口的并发调用共用同一次加载。
 * withStyle 为 false 时不挂样式（工作台入口：由设计器用 attachUniverEntryStyle 挂上、离开时移除）
 */
export const loadUniverEntry = <T>(
  name: UniverEntryName,
  check: (module: any) => boolean,
  options: { withStyle?: boolean } = {}
): Promise<T> => {
  if (!entryLoading[name]) {
    entryLoading[name] = load(name, check, options.withStyle !== false).catch((error) => {
      delete entryLoading[name]
      throw error
    })
  }
  return entryLoading[name] as Promise<T>
}

/** 加载 Excel 的 sheets 入口 */
export const loadUniverRuntime = (): Promise<UniverRuntime> =>
  loadUniverEntry<UniverRuntime>('sheets', (runtime) => typeof runtime.mountWorkbook === 'function')

/**
 * 宿主开放的浏览器处理能力：资源包清单声明的是引擎自身的编解码能力（如 sheets 的 xlsxExport、csvExport、pdfExport），
 * 是否开放由宿主决定；浏览器 XLSX 未通过保真验收（边框、数字格式、字体、图片、图表），Excel 导入导出只走服务端
 */
const AJ_UNIVER_IO_POLICY: Record<UniverEntryName, UniverIoCapabilities> = {
  sheets: {},
  'sheets-workbench': {},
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
