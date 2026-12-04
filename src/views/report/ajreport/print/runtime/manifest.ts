/**
 * 打印模板（HiPrint 引擎）运行时的依赖清单：固定版本、固定相对路径、应用写死的完整性摘要（SRI）。
 *
 * 来源：只读部署配置 VITE_AJREPORT_HIPRINT_BASE_URL，可配置为受信的 HTTPS CDN、同源目录或内网静态服务，没有默认值；
 * 留空时打印模板的设计器、预览与业务打印一律不加载（fail-closed），不内置任何默认 CDN。
 * 目录按 npm 包路径排列（<包名>@<版本>/<文件>），摘要随前端源码固定，不读取目录里自报的清单。
 *
 * 加载顺序按 0.0.62 发布版 UMD 的实际外部依赖核对（dist/vue-plugin-hiprint.js 的 UMD 头：
 * root 取 jQuery、JsBarcode、window["bwip-js"]、io、jspdf、canvg）：
 * 1. print-lock.css：必须是 media=print 的 link，文件名含 print-lock.css，打印时 HiPrint 只复制这类 link 进打印 iframe；
 * 2. jQuery → JsBarcode → bwip-js（全局名 bwipjs，加载后别名到 window["bwip-js"]）→ 插件；
 * 3. 不加载 socket.io-client：插件初始化会读取 io 外部依赖的 io 属性，宿主 iframe 先放一个空桩对象，插件把 window.io 设为 undefined；
 * 4. minicolors、nzh、dom-to-image-more 与 hiprint.css 已打进插件 JS，不单独加载；
 * 5. jspdf、canvg 只给下载 PDF（toPdf）用：UMD 在插件初始化时就取走外部依赖，所以只在点「下载 PDF」时另建一个
 *    PDF 专用宿主 iframe，按 jspdf → canvg → 插件的顺序加载；预览、设计、打印用的宿主 iframe 不加载它们。
 */

/** 引擎版本：写进导出文件，导入时比对 */
export const HIPRINT_ENGINE_VERSION = '0.0.62'

export interface HiprintRuntimeResource {
  /** 资源名，用于提示与去重 */
  name: string
  /** 依赖版本 */
  version: string
  kind: 'script' | 'print-style'
  url: string
  /** 应用固定的 SRI 摘要 */
  integrity: string
}

/** 一套可加载的运行时：资源地址与宿主 iframe CSP 允许的来源 */
export interface HiprintRuntimeSource {
  /** 来源说明，用于提示 */
  label: string
  /** 宿主 iframe CSP 允许的脚本、样式来源 */
  origin: string
  /** 预览、设计、打印用 */
  resources: HiprintRuntimeResource[]
  /** 下载 PDF 用：多 jspdf、canvg */
  pdfResources: HiprintRuntimeResource[]
}

type RuntimeFile = Omit<HiprintRuntimeResource, 'url'> & { path: string }

const PRINT_LOCK_CSS: RuntimeFile = {
  name: 'print-lock.css',
  version: HIPRINT_ENGINE_VERSION,
  kind: 'print-style',
  path: `vue-plugin-hiprint@${HIPRINT_ENGINE_VERSION}/dist/print-lock.css`,
  integrity: 'sha384-M324+Qvpb7QZxM85jBdBpu+NX8o7B0BmIKtYfavq6OVSPUgzkw+I4ogoIxpmgAQo'
}
const JQUERY: RuntimeFile = {
  name: 'jquery',
  version: '3.6.1',
  kind: 'script',
  path: 'jquery@3.6.1/dist/jquery.min.js',
  integrity: 'sha384-i61gTtaoovXtAbKjo903+O55Jkn2+RtzHtvNez+yI49HAASvznhe9sZyjaSHTau9'
}
const JSBARCODE: RuntimeFile = {
  name: 'jsbarcode',
  version: '3.11.5',
  kind: 'script',
  path: 'jsbarcode@3.11.5/dist/JsBarcode.all.min.js',
  integrity: 'sha384-tOUygabpHGzWXpKv3qJM5f9tSgU6p5f4ooCayrNDwzm3/3/CDMzgHMLQZiMMGghV'
}
const BWIP_JS: RuntimeFile = {
  name: 'bwip-js',
  version: '4.5.1',
  kind: 'script',
  path: 'bwip-js@4.5.1/dist/bwip-js-min.js',
  integrity: 'sha384-dq+q79ChfpjqVAKSnJQTHOKU7UnrQWyGu44+Cl6xngUgnJ9kEUsjS3U/vRF420By'
}
const JSPDF: RuntimeFile = {
  name: 'jspdf',
  version: '2.5.1',
  kind: 'script',
  path: 'jspdf@2.5.1/dist/jspdf.umd.min.js',
  integrity: 'sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk'
}
const CANVG: RuntimeFile = {
  name: 'canvg',
  version: '3.0.10',
  kind: 'script',
  path: 'canvg@3.0.10/lib/umd.js',
  integrity: 'sha384-engnMfSvis6iCtWqLq7IAMIktmbbpytiM/MsovuZEio1XZSbK1AtjlII29lrDssX'
}
const PLUGIN: RuntimeFile = {
  name: 'vue-plugin-hiprint',
  version: HIPRINT_ENGINE_VERSION,
  kind: 'script',
  path: `vue-plugin-hiprint@${HIPRINT_ENGINE_VERSION}/dist/vue-plugin-hiprint.js`,
  integrity: 'sha384-9smGkhKAtoVZ+rdQrBrmfonAjmzhPBXTtN0D3PG+Y+WjYnQOmjp83ukRGEhkF7yx'
}

/** 预览、设计、打印的加载顺序；print-lock.css 先于脚本 */
const RUNTIME_FILES = [PRINT_LOCK_CSS, JQUERY, JSBARCODE, BWIP_JS, PLUGIN]
/** 下载 PDF 的加载顺序：jspdf、canvg 先于插件 */
const PDF_RUNTIME_FILES = [PRINT_LOCK_CSS, JQUERY, JSBARCODE, BWIP_JS, JSPDF, CANVG, PLUGIN]

const toResources = (baseUrl: string, files: RuntimeFile[]): HiprintRuntimeResource[] =>
  files.map(({ path, ...file }) => ({ ...file, url: new URL(path, baseUrl).href }))

/** 按目录地址生成一套运行时；地址必须是 http(s)，以 / 结尾补齐 */
export const buildHiprintRuntimeSource = (
  baseUrl: string,
  label: string
): HiprintRuntimeSource => {
  const normalized = new URL(baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`, window.location.href)
  if (normalized.protocol !== 'https:' && normalized.protocol !== 'http:') {
    throw new Error(`打印组件资源地址只支持 http(s)：${baseUrl}`)
  }
  return {
    label,
    origin: normalized.origin,
    resources: toResources(normalized.href, RUNTIME_FILES),
    pdfResources: toResources(normalized.href, PDF_RUNTIME_FILES)
  }
}

/** 未配置正式运行时：设计器、预览、业务打印据此拒绝加载 */
export class HiprintRuntimeNotConfiguredError extends Error {
  constructor() {
    super(
      '打印组件资源地址未配置（VITE_AJREPORT_HIPRINT_BASE_URL），无法加载打印模板；请联系管理员配置受信的打印组件目录'
    )
    this.name = 'HiprintRuntimeNotConfiguredError'
  }
}

/**
 * 正式运行时：只读部署配置 VITE_AJREPORT_HIPRINT_BASE_URL，没有默认值；未配置时抛 HiprintRuntimeNotConfiguredError（fail-closed）
 */
export const getConfiguredHiprintRuntime = (): HiprintRuntimeSource => {
  const baseUrl = (import.meta.env.VITE_AJREPORT_HIPRINT_BASE_URL || '').trim()
  if (!baseUrl) throw new HiprintRuntimeNotConfiguredError()
  return buildHiprintRuntimeSource(baseUrl, '部署配置的打印组件目录')
}
