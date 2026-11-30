/**
 * 报表组件运行时（Univer + yudao-univer）的地址解析与按入口加载（上游跟进 AF.24，yudao-univer 接入 Y2）。
 *
 * 运行时是锁定版本的 Univer 开源包加 yudao-univer 源码打成的外置 ESM 资源包（ajreport-univer-runtime），不随前端发布，也不进前端的 dist：
 * 部署方把资源包的整个版本目录原样放到自己的静态服务器、内网目录或 CDN，地址通过构建变量 VITE_AJREPORT_UNIVER_BASE_URL 配置（只有这一个地址）。
 * 资源包有两个入口：sheets（Excel 设计器、查看器、匿名分享）、docs（Word 设计器、查看器、匿名分享），打开对应页面时才下载，同一页面每个入口只加载一次。
 * 1. 资源包目录里有 manifest.json（版本、各入口的接口版本与浏览器 IO 能力、各文件的完整性摘要）、sheets.js、docs.js、各自的样式和 chunks/；
 * 2. 入口脚本与样式按清单里的摘要做完整性校验（SRI）；入口再按带内容哈希的文件名加载分块，浏览器不逐个校验分块；
 * 3. 资源服务器与管理后台不同源时，要对整个目录返回 Access-Control-Allow-Origin（* 或管理后台的源）；
 * 4. 宿主页面如果自己设置了 CSP，要在 script-src、style-src、connect-src 里放行资源服务器的源；不需要 unsafe-eval。
 */

/** 未配置资源地址时的提示 */
export const UNIVER_BASE_URL_MISSING =
  '未配置报表组件（Univer）的资源地址：请部署方把资源包放到静态服务器或 CDN，设置 VITE_AJREPORT_UNIVER_BASE_URL 后重新构建前端'

/** 资源包的入口：sheets 给 Excel，docs 给 Word */
export type UniverEntryName = 'sheets' | 'docs'

/** 前端按这些接口版本调用各入口；清单里入口的 api 不一致时拒绝加载，提示更换资源包 */
export const UNIVER_RUNTIME_API: Record<UniverEntryName, number> = { sheets: 2, docs: 1 }

/** 入口的显示名，用于提示 */
const ENTRY_LABELS: Record<UniverEntryName, string> = {
  sheets: 'Excel 表格组件',
  docs: 'Word 文档组件'
}

/**
 * 入口声明的浏览器处理能力：只有验收范围内的格式为 true，宿主据此决定菜单里是否出现「浏览器处理」；
 * 回滚到不声明该能力的资源包时，浏览器选项随之收回
 */
export interface UniverIoCapabilities {
  xlsxExport?: boolean
  xlsxImport?: boolean
  docxExport?: boolean
  docxImport?: boolean
}

/** 资源包清单（manifest.json） */
export interface UniverManifest {
  name: string
  version: string
  univer: string
  entries: Record<
    string,
    { api: number; entry: string; style: string; io?: UniverIoCapabilities; ioNote?: string }
  >
  yudaoUniver?: { packages: Record<string, { version: string }>; sourceSha256: string }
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

/** mountWorkbook 的选项，说明见资源包 runtime.js */
export interface UniverMountOptions {
  mode?: 'edit' | 'view'
  hideHeaders?: boolean
  renderChart?: (
    element: HTMLElement,
    chart: AjExcelChart,
    context: { mode: 'edit' | 'view'; chartId: string }
  ) => UniverChartInstance | void
  onSelection?: (cell: UniverCellInfo) => void
  onDrop?: (cell: { row: number; column: number; sheetId: string }) => void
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
  new Promise<void>((resolve, reject) => {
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
    link.onload = () => resolve()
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
  try {
    const response = await fetch(baseUrl + 'manifest.json', {
      cache: 'no-cache',
      credentials: 'omit'
    })
    if (!response.ok) throw new Error('HTTP ' + response.status)
    return await response.json()
  } catch (error) {
    throw new Error(
      `报表组件的资源清单加载失败（${baseUrl}manifest.json）：${(error as Error).message}`
    )
  }
}

const loadManifest = (): Promise<UniverManifest> => {
  if (!manifestLoading) {
    manifestLoading = (async () => fetchManifest(resolveUniverBaseUrl()))().catch((error) => {
      manifestLoading = null
      throw error
    })
  }
  return manifestLoading
}

const load = async (name: UniverEntryName, check: (module: any) => boolean) => {
  const label = ENTRY_LABELS[name]
  const baseUrl = resolveUniverBaseUrl()
  const manifest = await loadManifest()
  // 1. 入口与接口版本：清单里没有这个入口（如 1.6.2-aj.6 等只有 runtime.js 的旧资源包），或接口版本不一致时拒绝，不半加载
  const declared = manifest.entries?.[name]
  if (!declared) {
    throw new Error(
      `${label}的资源包与前端不匹配：资源包 ${manifest.version || ''} 没有 ${name} 入口，请更换为带 sheets、docs 两个入口的资源包`
    )
  }
  if (declared.api !== UNIVER_RUNTIME_API[name]) {
    throw new Error(
      `${label}的资源包与前端不匹配：资源包 ${name} 入口的接口版本 ${declared.api}，前端需要 ${UNIVER_RUNTIME_API[name]}，请更换对应版本的资源包`
    )
  }
  const entry = manifest.files?.[declared.entry]
  const style = manifest.files?.[declared.style]
  if (!entry?.integrity || !style?.integrity) {
    throw new Error(`${label}的资源清单不完整：缺少入口脚本或样式的完整性摘要`)
  }
  // 2. 样式、入口脚本：带完整性校验。入口先以 modulepreload 取回并校验，import() 复用这次取回的内容
  await appendLink({
    rel: 'stylesheet',
    href: baseUrl + declared.style,
    integrity: style.integrity,
    crossorigin: 'anonymous'
  })
  await appendLink({
    rel: 'modulepreload',
    href: baseUrl + declared.entry,
    integrity: entry.integrity,
    crossorigin: 'anonymous'
  })
  const runtime = await import(/* @vite-ignore */ baseUrl + declared.entry)
  if (runtime.RUNTIME?.api !== UNIVER_RUNTIME_API[name] || !check(runtime)) {
    throw new Error(`${label}的入口脚本与清单不一致，请检查资源包是否完整`)
  }
  return runtime
}

/** 按入口名加载运行时；同一入口的并发调用共用同一次加载 */
export const loadUniverEntry = <T>(
  name: UniverEntryName,
  check: (module: any) => boolean
): Promise<T> => {
  if (!entryLoading[name]) {
    entryLoading[name] = load(name, check).catch((error) => {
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
 * 入口声明的浏览器处理能力（随资源包版本走）；清单加载失败或没有声明时都按不支持处理，菜单里只保留服务端
 */
export const getUniverIoCapabilities = async (
  name: UniverEntryName
): Promise<UniverIoCapabilities> => {
  try {
    return { ...((await loadManifest()).entries?.[name]?.io ?? {}) }
  } catch {
    return {}
  }
}
