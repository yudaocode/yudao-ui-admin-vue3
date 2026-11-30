/**
 * Excel 表格运行时（Univer）的地址解析与按需加载（上游跟进 AF.24）。
 *
 * 运行时是锁定版本的 Univer 开源包打成的外置 ESM 资源包（ajreport-univer-runtime），不随前端发布，也不进前端的 dist：
 * 部署方把资源包的整个目录原样放到自己的静态服务器或 CDN，地址通过构建变量 VITE_AJREPORT_UNIVER_BASE_URL 配置（只有这一个地址）。
 * 打开 Excel 设计器、查看器、匿名分享页时才下载，其他页面不受影响。
 * 1. 资源包目录里有 manifest.json（版本、接口版本、各文件的完整性摘要）、runtime.js、runtime.css 和 chunks/；
 * 2. 入口脚本与样式按清单里的摘要做完整性校验（SRI）；入口再按带内容哈希的文件名加载分块，浏览器不逐个校验分块；
 * 3. 资源服务器与管理后台不同源时，要对整个目录返回 Access-Control-Allow-Origin（* 或管理后台的源）；
 * 4. 宿主页面如果自己设置了 CSP，要在 script-src、style-src、connect-src 里放行资源服务器的源；不需要 unsafe-eval。
 */

/** 未配置资源地址时的提示 */
export const UNIVER_BASE_URL_MISSING =
  '未配置 Excel 表格组件（Univer）的资源地址：请部署方把资源包放到静态服务器或 CDN，设置 VITE_AJREPORT_UNIVER_BASE_URL 后重新构建前端'

/** 前端按这个接口版本调用运行时；资源包的 manifest.api 不一致时拒绝加载，提示更换资源包 */
export const UNIVER_RUNTIME_API = 2

/** 资源包清单（manifest.json） */
export interface UniverManifest {
  name: string
  version: string
  api: number
  univer: string
  entry: string
  style: string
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

/** 运行时模块（资源包的 runtime.js） */
export interface UniverRuntime {
  RUNTIME: { univer: string; version: string; api: number }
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
    throw new Error(`Excel 表格组件的资源地址不合法：${raw}`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Excel 表格组件的资源地址必须是 http 或 https 地址：${raw}`)
  }
  url.search = ''
  url.hash = ''
  return url.href
}

/** 同一页面只加载一次；失败后清掉，下次进入可以重试 */
let loading: Promise<UniverRuntime> | null = null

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

const load = async (): Promise<UniverRuntime> => {
  // 1. 清单：版本、接口版本与完整性摘要；不缓存，换资源包后立即生效
  const baseUrl = resolveUniverBaseUrl()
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
      `Excel 表格组件的资源清单加载失败（${baseUrl}manifest.json）：${(error as Error).message}`
    )
  }
  if (manifest.api !== UNIVER_RUNTIME_API) {
    throw new Error(
      `Excel 表格组件的资源包与前端不匹配：资源包接口版本 ${manifest.api}，前端需要 ${UNIVER_RUNTIME_API}，请更换对应版本的资源包`
    )
  }
  const entry = manifest.files?.[manifest.entry]
  const style = manifest.files?.[manifest.style]
  if (!entry?.integrity || !style?.integrity) {
    throw new Error('Excel 表格组件的资源清单不完整：缺少入口脚本或样式的完整性摘要')
  }
  // 2. 样式、入口脚本：带完整性校验。入口先以 modulepreload 取回并校验，import() 复用这次取回的内容
  await appendLink({
    rel: 'stylesheet',
    href: baseUrl + manifest.style,
    integrity: style.integrity,
    crossorigin: 'anonymous'
  })
  await appendLink({
    rel: 'modulepreload',
    href: baseUrl + manifest.entry,
    integrity: entry.integrity,
    crossorigin: 'anonymous'
  })
  const runtime: UniverRuntime = await import(/* @vite-ignore */ baseUrl + manifest.entry)
  if (runtime.RUNTIME?.api !== UNIVER_RUNTIME_API || typeof runtime.mountWorkbook !== 'function') {
    throw new Error('Excel 表格组件的入口脚本与清单不一致，请检查资源包是否完整')
  }
  return runtime
}

/** 加载运行时；并发调用共用同一次加载 */
export const loadUniverRuntime = (): Promise<UniverRuntime> => {
  if (!loading) {
    loading = load().catch((error) => {
      loading = null
      throw error
    })
  }
  return loading
}
