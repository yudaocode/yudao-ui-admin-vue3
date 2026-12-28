import type { HiprintRuntimeResource, HiprintRuntimeSource } from './manifest'

import { HIPRINT_ENGINE_VERSION } from './manifest'

/**
 * 打印模板（HiPrint 引擎）的宿主 iframe 与运行时加载器。
 *
 * 1. 运行时只在打印模板的预览、设计入口按需加载：每个使用者自建一个同源 srcdoc 宿主 iframe，HiPrint 与它的 jQuery 只进这个 iframe，
 *    主文档的 window.$、jQuery、io、hiprint 与 Element Plus 样式不被改动；关闭时移除 iframe，事件与 DOM 一起回收。
 *    同源 iframe 只隔离全局对象与样式的生命周期，不是安全边界；模板与数据的安全边界见 templateSafety.ts。
 * 2. 宿主 iframe 自带一份 CSP（meta）：脚本、样式只允许所用运行时（manifest.ts）的来源，connect-src 'none' 禁止任何 XHR、fetch、WebSocket，
 *    作为“不连接本机打印客户端”的浏览器层兜底；主站 CSP 不放宽。strict 模式不放行 unsafe-eval，compat 模式只在本 iframe 内放行。
 * 3. 不加载 socket.io-client，放空桩让插件把 window.io 置为 undefined；再关掉 autoConnect，屏蔽客户端连接与客户端 API。
 * 4. 每个资源按应用固定的 SRI 摘要加载；成功的资源缓存在本 iframe 里，失败的移除标签后可重试，不重复插入；每个资源有超时。
 *    失败时用主文档的 fetch 诊断一次 HTTP 状态，只用于提示；不自动改用其他地址。
 */

/** 宿主 iframe 的 CSP 模式：strict 不含 unsafe-eval（验收 L9）；compat 只在宿主 iframe 内放行 unsafe-eval */
export type HiprintCspMode = 'strict' | 'compat'

export interface HiprintHostOptions {
  runtime: HiprintRuntimeSource // 运行时来源：决定资源地址与 CSP 允许的来源
  cspMode?: HiprintCspMode
  timeoutMs?: number // 单个资源的超时，毫秒，默认 20 秒
  imageOrigins?: string[] // 额外允许的图片来源（CSP img-src），默认只有本站与 data:、blob:
}

/** 资源加载失败：带资源名、版本、地址与诊断到的 HTTP 状态 */
export class HiprintRuntimeError extends Error {
  constructor(
    message: string,
    readonly resource?: HiprintRuntimeResource,
    readonly status?: number | string
  ) {
    super(message)
    this.name = 'HiprintRuntimeError'
  }
}

/** 已加载资源的记录（耗时用于 L3 的冷、热缓存对比） */
export interface HiprintLoadRecord {
  name: string
  version: string
  url: string
  elapsedMs: number
}

const CLIENT_API_NAMES = [
  'print2',
  'getClients',
  'getClientInfo',
  'getPrinterList',
  'refreshPrinterList',
  'getAddress',
  'ippPrint',
  'ippRequest',
  'setHost',
  'start',
  'reconnect'
] // 客户端直打与客户端信息相关的 API：一律屏蔽，暂不支持客户端直打

const CLIENT_DISABLED_MESSAGE =
  '打印客户端直打未开放：首步只支持浏览器打印（客户端直打在第二步经 Java 中转接入）'

const DEFAULT_TIMEOUT_MS = 20000

/** 一维码左右静区：10 个模块宽（Code128、Code39、ITF 的最低要求；EAN、UPC 另有引擎自带的空白） */
const LINEAR_QUIET_ZONE_MODULES = 10

const LINEAR_BARCODE_ATTR = 'data-aj-linear-barcode' // 本运行时生成的一维码 SVG 的标记，PDF 栅格只对带标记的提高倍数

/** PDF 栅格化时一维码 SVG 转画布的倍数：上游按 1 倍 CSS 像素转，再随整页放大，条空边缘被插值抹灰 */
const PDF_LINEAR_RASTER_SCALE = 4

const PDF_LINEAR_RASTER_MAX_PIXELS = 4000000 // 单个一维码画布的像素上限（约 16 MB RGBA），超出时降低倍数

/**
 * 是否真正的一维码：按 bwip-js 的编码结果判断，只有一段条空序列（sbs）的才算。
 * 二维码、堆叠码（codablockf、code16k、databarstacked 等）、复合码的编码结果是点阵（pixs）或多段，保留上游的生成方式
 */
export const isLinearSymbol = (bwip: any, options: any) => {
  try {
    const symbols = bwip.raw(options.bcid, String(options.text ?? ''), '')
    return Array.isArray(symbols) && symbols.length === 1 && Array.isArray(symbols[0]?.sbs)
  } catch {
    // 编码失败交给上游原样生成并提示
    return false
  }
}

/**
 * 一维码传给 bwip-js 的参数：去掉 width，加左右静区。
 * width 会让 bwip-js 把全部模块压进元素宽度再按整数像素取整，条空比例失真（同一模块宽度画成 1、2、3 像素不等），扫描器解不出；
 * 去掉后按整数模块生成，SVG 仍由 preserveAspectRatio 等比例横向缩放到元素宽度，矢量缩放不改变条空比例
 */
export const toLinearBarcodeOptions = (options: any) => {
  const { width: _width, ...rest } = options
  return {
    ...rest,
    paddingwidth: options.paddingwidth ?? LINEAR_QUIET_ZONE_MODULES
  }
}

/** 一维码画布倍数：按像素上限收缩；尺寸无效或收缩到 1 倍以下时返回 0，交给上游原样处理 */
export const linearRasterScale = (width: number, height: number) => {
  if (!(width > 0 && height > 0)) {
    return 0
  }
  const scale = Math.min(
    PDF_LINEAR_RASTER_SCALE,
    Math.sqrt(PDF_LINEAR_RASTER_MAX_PIXELS / (width * height))
  )
  return scale > 1 ? scale : 0
}

/**
 * 额外图片来源只接受 http(s) 地址，按 origin 归一化；其余（通配、仅协议、带引号或空白的主机名等）一律丢弃，不进 CSP。
 * 主机名只允许字母、数字、点、短横线（URL 解析会把 "https: 'x'" 解析成主机名 %20'x'，这里拒绝）
 */
const normalizeImageOrigins = (imageOrigins: string[]) => {
  const result = new Set<string>()
  for (const item of imageOrigins) {
    try {
      const url = new URL(item)
      const validHost = /^[A-Za-z0-9.-]+(:\d+)?$/.test(url.host)
      if ((url.protocol === 'https:' || url.protocol === 'http:') && validHost) {
        result.add(url.origin)
      }
    } catch {
      // 不是完整地址，丢弃
    }
  }
  return [...result]
}

/** 生成打印 iframe 的内容安全策略，兼容模式放开 unsafe-eval */
const buildCsp = (mode: HiprintCspMode, origin: string, imageOrigins: string[]) => {
  const script = [origin]
  if (mode === 'compat') {
    script.push(`'unsafe-eval'`)
  }
  return [
    `default-src 'none'`,
    `script-src ${script.join(' ')}`,
    // 插件把 hiprint.css 打进 JS 后用 <style> 注入，元素大量使用行内样式，所以样式需要 unsafe-inline
    `style-src ${origin} 'unsafe-inline'`,
    `img-src 'self' data: blob: ${normalizeImageOrigins(imageOrigins).join(' ')}`.trim(),
    `font-src 'self' data:`,
    `connect-src 'none'`,
    `object-src 'none'`,
    `base-uri 'none'`,
    `form-action 'none'`
  ].join('; ')
}

const escapeAttribute = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

const escapeText = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** CSS 字符串里的引号、反斜杠与换行转义，放进 url("...") 不会提前闭合 */
const escapeCssString = (value: string) =>
  value
    .replace(/[\\"]/g, '\\$&')
    .replace(/[\n\r\f]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `)

/**
 * 页码文字：${paperNo}、${paperCount} 全部替换成数字，其余按纯文本转义（引擎用 .html() 写入页码）。
 * 格式串原样从模板交给引擎（预览、设计器都不预先转义），转义只在这里做一次
 */
export const formatPaperNumberText = (format: string, paperNo: number, paperCount: number) =>
  format
    .split(/(\$\{paperNo\}|\$\{paperCount\})/)
    .map((part) =>
      part === '${paperNo}'
        ? String(paperNo)
        : part === '${paperCount}'
          ? String(paperCount)
          : escapeText(part)
    )
    .join('')

/** 生成打印 iframe 的 srcdoc 页面 */
const buildSrcdoc = (csp: string) =>
  [
    '<!doctype html><html><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${escapeAttribute(csp)}">`,
    '<style>html,body{margin:0;padding:0;background:#f5f7fa}',
    '#aj-hiprint-preview{padding:12px}',
    '#aj-hiprint-preview .hiprint-printPaper{margin:0 auto 12px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.15)}',
    '</style></head><body><div id="aj-hiprint-preview"></div></body></html>'
  ].join('')

/** 失败后用主文档诊断一次 HTTP 状态（脚本、样式的 onerror 拿不到状态）；仅用于提示 */
const diagnoseStatus = async (url: string): Promise<number | string> => {
  try {
    const response = await fetch(url, { method: 'GET', mode: 'cors', cache: 'no-store' })
    return response.status
  } catch (error: any) {
    return error?.message || 'network error'
  }
}

/**
 * 一个宿主 iframe。用法：new → load() → render() / print() → destroy()。
 * load() 可重复调用：已成功的资源不再加载，失败的移除后重新加载。
 */
export class HiprintHost {
  readonly frame: HTMLIFrameElement
  readonly cspMode: HiprintCspMode
  readonly runtime: HiprintRuntimeSource
  readonly violations: string[] = [] // 宿主 iframe 内记录到的 CSP 违规（连接、eval、外部资源被拦）
  readonly records: HiprintLoadRecord[] = [] // 已加载资源的耗时

  private readonly timeoutMs: number
  private framePromise: Promise<Window>
  private loaded = new Map<string, Promise<void>>()
  private readyPromise: Promise<any> | null = null
  private destroyed = false

  constructor(container: HTMLElement, options: HiprintHostOptions) {
    this.runtime = options.runtime
    this.cspMode = options.cspMode || 'strict'
    this.timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-modals')
    frame.setAttribute('title', '打印模板预览')
    frame.dataset.ajHiprintHost = HIPRINT_ENGINE_VERSION
    frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#f5f7fa'
    this.framePromise = new Promise<Window>((resolve) => {
      frame.addEventListener(
        'load',
        () => {
          const win = frame.contentWindow as Window
          win.document.addEventListener('securitypolicyviolation', (event) => {
            this.violations.push(
              `${event.effectiveDirective}: ${event.blockedURI || '(inline)'}${
                event.sample ? ` · ${event.sample}` : ''
              }`
            )
          })
          resolve(win)
        },
        { once: true }
      )
    })
    frame.srcdoc = buildSrcdoc(
      buildCsp(this.cspMode, this.runtime.origin, options.imageOrigins || [])
    )
    this.frame = frame
    container.appendChild(frame)
  }

  /** 宿主 iframe 的 window（加载前为 null） */
  get window(): any {
    return this.frame.contentWindow
  }

  /** 加载运行时并初始化引擎，返回 iframe 内的 hiprint 对象；失败抛 HiprintRuntimeError，可再次调用重试 */
  load(resources: HiprintRuntimeResource[] = this.runtime.resources): Promise<any> {
    if (this.destroyed) {
      return Promise.reject(new HiprintRuntimeError('打印预览已关闭'))
    }
    if (!this.readyPromise) {
      this.readyPromise = this.doLoad(resources).catch((error) => {
        this.readyPromise = null
        throw error
      })
    }
    return this.readyPromise
  }

  private async doLoad(resources: HiprintRuntimeResource[]) {
    const win: any = await this.framePromise
    for (const resource of resources) {
      if (resource.name === 'vue-plugin-hiprint') {
        // 插件初始化时读取 io 外部依赖的 io 属性：放空桩，插件随后把 window.io 置为 undefined，hasIo() 为假
        if (!win.hiprint) {
          win.io = {}
        }
      }
      await this.loadResource(win, resource)
      if (resource.name === 'bwip-js' && win.bwipjs && !win['bwip-js']) {
        // 插件按 UMD 根名 window["bwip-js"] 取 bwip-js，发布包的全局名是 bwipjs
        win['bwip-js'] = win.bwipjs
      }
    }
    return this.initEngine(win)
  }

  private loadResource(win: any, resource: HiprintRuntimeResource): Promise<void> {
    const key = `${resource.name}|${resource.url}|${resource.integrity}`
    const cached = this.loaded.get(key)
    if (cached) {
      return cached
    }
    const doc: Document = win.document
    // 上一次失败留下的同名标签先移除，避免重复插入
    doc
      .querySelectorAll(`[data-aj-hiprint="${resource.name}"]`)
      .forEach((element) => element.remove())
    const startedAt = performance.now()
    const promise = new Promise<void>((resolve, reject) => {
      let element: HTMLScriptElement | HTMLLinkElement
      if (resource.kind === 'script') {
        const script = doc.createElement('script')
        script.async = false
        script.src = resource.url
        element = script
      } else {
        const link = doc.createElement('link')
        link.rel = 'stylesheet'
        // HiPrint 打印时只复制 href 含 print-lock.css、media=print 的 link 进打印 iframe
        link.media = 'print'
        link.href = resource.url
        element = link
      }
      element.integrity = resource.integrity
      element.crossOrigin = 'anonymous'
      element.dataset.ajHiprint = resource.name
      let settled = false
      const timer = window.setTimeout(() => {
        if (settled) {
          return
        }
        settled = true
        element.remove()
        reject(
          new HiprintRuntimeError(
            `打印组件资源加载超时（${Math.round(this.timeoutMs / 1000)} 秒）：${resource.name}@${resource.version} ${resource.url}`,
            resource,
            'timeout'
          )
        )
      }, this.timeoutMs)
      element.onload = () => {
        if (settled) {
          return
        }
        settled = true
        window.clearTimeout(timer)
        this.records.push({
          name: resource.name,
          version: resource.version,
          url: resource.url,
          elapsedMs: Math.round(performance.now() - startedAt)
        })
        resolve()
      }
      element.onerror = async () => {
        if (settled) {
          return
        }
        settled = true
        window.clearTimeout(timer)
        element.remove()
        const status = await diagnoseStatus(resource.url)
        const reason =
          status === 200
            ? '地址可访问，但完整性校验（SRI）未通过或被宿主 CSP 拦截'
            : `HTTP 状态 ${status}`
        reject(
          new HiprintRuntimeError(
            `打印组件资源加载失败（${reason}）：${resource.name}@${resource.version} ${resource.url}`,
            resource,
            status
          )
        )
      }
      doc.head.appendChild(element)
    })
    // 只缓存成功：失败清掉，下次 load() 重新加载
    this.loaded.set(key, promise)
    promise.catch(() => this.loaded.delete(key))
    return promise
  }

  private initEngine(win: any) {
    const plugin = win['vue-plugin-hiprint']
    const hiprint = win.hiprint
    if (!plugin || !hiprint || typeof hiprint.init !== 'function' || !hiprint.PrintTemplate) {
      throw new HiprintRuntimeError(
        `打印组件版本不符：未找到 hiprint ${HIPRINT_ENGINE_VERSION} 的入口对象`
      )
    }
    // 关闭自动连接，并屏蔽客户端连接与客户端 API
    win.autoConnect = false
    const blocked = () => {
      throw new Error(CLIENT_DISABLED_MESSAGE)
    }
    const socket = win.hiwebSocket
    if (socket) {
      try {
        socket.stop?.()
      } catch {
        // 未连接时 stop 可能报错，忽略
      }
      socket.hasIo = () => false
      for (const name of CLIENT_API_NAMES) {
        if (typeof socket[name] === 'function') {
          socket[name] = blocked
        }
      }
    }
    // hiprint 是只读的模块命名空间对象，不能改；它的客户端函数都经由上面已屏蔽的 hiwebSocket。模板实例上的客户端方法在原型上屏蔽
    const templateProto = hiprint.PrintTemplate.prototype
    for (const name of CLIENT_API_NAMES) {
      if (typeof templateProto[name] === 'function') {
        templateProto[name] = blocked
      }
    }
    hiprint.init({ providers: [new plugin.defaultElementTypeProvider()] })
    this.patchPaperNumber(hiprint)
    this.patchImage(hiprint)
    this.patchBarcodeDisplayValue(win)
    this.patchLinearBarcode(win, hiprint)
    this.patchSvgRaster(win, hiprint)
    return hiprint
  }

  /**
   * 条码元素（bwip-js）的一维码按整数模块生成并补左右静区（见 toLinearBarcodeOptions），SVG 加上 LINEAR_BARCODE_ATTR 标记。
   * 只在条码元素的 initBarcode 调用期间、且 isLinearSymbol 为真时改写参数；二维码元素、多行码制等其他调用不受影响。预览、浏览器打印、PDF 共用
   */
  private patchLinearBarcode(win: any, hiprint: any) {
    const bwip = win['bwip-js']
    const probe = new hiprint.PrintTemplate({
      template: {
        panels: [
          {
            index: 0,
            width: 10,
            height: 10,
            printElements: [
              {
                options: { left: 0, top: 0, width: 10, height: 10 },
                printElementType: { type: 'barcode', title: '' }
              }
            ]
          }
        ]
      }
    })
    const element = probe.printPanels?.[0]?.printElements?.[0]
    const proto = element && Object.getPrototypeOf(element)
    if (
      !proto ||
      typeof proto.initBarcode !== 'function' ||
      typeof bwip?.toSVG !== 'function' ||
      typeof bwip.raw !== 'function'
    ) {
      throw new HiprintRuntimeError(
        '打印组件版本不符：未找到条码元素的生成入口，无法修正条码宽度与静区'
      )
    }
    let depth = 0
    const initBarcode = proto.initBarcode
    proto.initBarcode = function (this: unknown, ...args: unknown[]) {
      depth++
      try {
        return initBarcode.apply(this, args)
      } finally {
        depth--
      }
    }
    const toSVG = bwip.toSVG
    bwip.toSVG = function (this: unknown, options: any, ...rest: unknown[]) {
      if (
        depth === 0 ||
        !options ||
        typeof options !== 'object' ||
        !isLinearSymbol(bwip, options)
      ) {
        return toSVG.call(this, options, ...rest)
      }
      const svg = toSVG.call(this, toLinearBarcodeOptions(options), ...rest)
      return typeof svg === 'string'
        ? svg.replace(/^<svg\b/, `<svg ${LINEAR_BARCODE_ATTR}=""`)
        : svg
    }
  }

  /**
   * 下载 PDF 时一维码 SVG 转画布改为高倍栅格：上游 svg2canvas 按元素的 CSS 像素建画布（1 倍），条码每个模块只有 1 像素左右，
   * 整页再按 scale 2 放大、转 JPEG 后条空边缘发灰，扫描器解不出。这里只把带 LINEAR_BARCODE_ATTR 的 SVG 按 linearRasterScale 倍建画布，
   * canvg 不按 SVG 尺寸改画布（ignoreDimensions），显示尺寸仍是原来的 CSS 像素，版面不变；
   * 表格单元格里的条码、二维码 SVG：上游按父元素的行内样式取尺寸，单元格、二维码容器没有行内宽度，得到 NaN，
   * 条码列在 PDF 里空白，二维码画布被 canvg 按默认视口撑大，同表的行被拉开、错位。
   * svg2canvas 调用时 HTML 还没进文档，这里临时放进上游的临时容器，按计算样式取 SVG 的 CSS 使用尺寸
   * （不用 getBoundingClientRect：表格可旋转，外接矩形会交换或放大宽高），量完移出（上游随后自己放入）。
   * 画布沿用 SVG 的显示方式、外边距（条码左右各 10pt，即静区）与垂直对齐，单元格布局不变。
   * 其余 SVG（独立二维码、文本条码、多行码制）仍走上游 svg2canvas。只有 PDF 宿主加载了 canvg，其他宿主保持上游实现
   */
  private patchSvgRaster(win: any, hiprint: any) {
    const Canvg = win.canvg?.Canvg || win.canvg?.default
    const proto = hiprint.PrintTemplate.prototype
    if (!Canvg || typeof Canvg.fromString !== 'function') {
      return
    }
    if (
      typeof proto.svg2canvas !== 'function' ||
      typeof proto.parentWidthHeight !== 'function' ||
      typeof proto.getTempContainer !== 'function'
    ) {
      throw new HiprintRuntimeError(
        '打印组件版本不符：未找到 PDF 的 SVG 转换入口，无法提高条码栅格精度'
      )
    }
    /** 按显示尺寸（CSS 像素）与倍数把 SVG 画进画布；canvg 不按 SVG 尺寸改画布 */
    const rasterize = (svg: SVGElement, markup: string, width: number, height: number) => {
      const scale = linearRasterScale(width, height)
      // 尺寸无效，或按像素上限收缩到 1 倍以下：留给上游处理
      if (!scale) {
        return null
      }
      const canvas: HTMLCanvasElement = svg.ownerDocument.createElement('canvas')
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      Canvg.fromString(canvas.getContext('2d'), markup, { ignoreDimensions: true }).render()
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      return canvas
    }
    const replace = (svg: SVGElement, canvas: HTMLCanvasElement) => {
      const parent = svg.parentNode as HTMLElement
      parent.insertBefore(canvas, svg)
      parent.removeChild(svg)
    }
    const serialize = (svg: SVGElement) => new win.XMLSerializer().serializeToString(svg)
    /** SVG 声明的显示尺寸（行内样式优先，其次 CSS 兼容的 presentation attribute），保留百分比、calc 语义 */
    const declaredSize = (svg: SVGElement, prop: 'width' | 'height') => {
      const inline = svg.style.getPropertyValue(prop)
      if (inline) {
        return inline
      }
      const attr = svg.getAttribute(prop)?.trim()
      if (!attr) {
        return ''
      }
      const value = /^\d*\.?\d+$/.test(attr) ? `${attr}px` : attr
      return win.CSS?.supports?.(prop, value) ? value : ''
    }
    const svg2canvas = proto.svg2canvas
    proto.svg2canvas = function (this: any, target: any) {
      target.find(`svg[${LINEAR_BARCODE_ATTR}]`).each((_index: number, svg: SVGElement) => {
        const size = this.parentWidthHeight(svg.parentNode)
        const canvas = rasterize(svg, serialize(svg), size.width, size.height)
        if (canvas) {
          replace(svg, canvas)
        }
      })
      // 表格单元格里的条码列（JsBarcode）与二维码列（QRCode）SVG
      const tableSvgs: SVGElement[] = target
        .find('td > svg.hibarcode_imgcode, td > .hiqrcode_imgcode > svg')
        .toArray()
      if (tableSvgs.length) {
        const root: HTMLElement = target[0]
        const container: HTMLElement | undefined = root.isConnected
          ? undefined
          : this.getTempContainer()[0]
        container?.appendChild(root)
        try {
          // 先统一量尺寸再替换，避免替换过程改变后续单元格的排版；计算样式是实时对象，取值留存
          const measured = tableSvgs.map((svg) => {
            const style = win.getComputedStyle(svg)
            return {
              svg,
              width: parseFloat(style.width),
              height: parseFloat(style.height),
              display: style.display,
              margin: style.margin,
              verticalAlign: style.verticalAlign
            }
          })
          measured.forEach(({ svg, width, height, display, margin, verticalAlign }) => {
            const scale = linearRasterScale(width, height)
            if (!scale) {
              return
            }
            // SVG 的 width、height 是 calc() 或百分比，canvg 解析不了：副本改成画布像素
            const copy = svg.cloneNode(true) as SVGElement
            copy.removeAttribute('style')
            copy.setAttribute('width', String(Math.round(width * scale)))
            copy.setAttribute('height', String(Math.round(height * scale)))
            const canvas = rasterize(svg, serialize(copy), width, height)
            if (!canvas) {
              return
            }
            // 显示尺寸沿用 SVG 的声明值，避免固定像素改变表格自动布局；缺失时才用已测像素
            canvas.style.width = declaredSize(svg, 'width') || canvas.style.width
            canvas.style.height = declaredSize(svg, 'height') || canvas.style.height
            canvas.style.display = display
            canvas.style.margin = margin
            canvas.style.verticalAlign = verticalAlign
            replace(svg, canvas)
          })
        } finally {
          // 用原生 remove 移出，不经 jQuery 清理数据；上游随后把它放进临时容器
          if (container) {
            root.remove()
          }
        }
      }
      return svg2canvas.call(this, target)
    }
  }

  /**
   * 条码下方文字改为纯文本：上游 0.0.62 在文本元素条码 text 模式、表格条码列 showCodeTitle 时，
   * 用 $(...).find('.hibarcode_displayValue').html(条码值) 写入。只在本宿主 iframe 的 jQuery 上挂钩，
   * 且仅当集合里全部是 class 仅为 hibarcode_displayValue 的 DIV、参数是字符串时改用 .text()；
   * 条码编码仍用原值，其他 .html() 调用与主 window 不受影响
   */
  private patchBarcodeDisplayValue(win: any) {
    const fn = win.jQuery?.fn
    if (!fn || typeof fn.html !== 'function' || typeof fn.text !== 'function') {
      throw new HiprintRuntimeError(
        '打印组件版本不符：未找到宿主 iframe 的 jQuery，无法安全写入条码文字'
      )
    }
    const originalHtml = fn.html
    fn.html = function (this: any, ...args: unknown[]) {
      const value = args[0]
      if (
        args.length === 1 &&
        typeof value === 'string' &&
        this.length > 0 &&
        Array.prototype.every.call(
          this,
          (el: any) =>
            el?.nodeType === 1 &&
            el.tagName === 'DIV' &&
            el.classList.length === 1 &&
            el.classList.contains('hibarcode_displayValue')
        )
      ) {
        return fn.text.call(this, value)
      }
      return originalHtml.apply(this, args)
    }
  }

  /**
   * 页码格式不再走 eval：上游把格式串替换首个 paperNo、paperCount 后当模板字符串 eval，结果用 .html() 写入页码。
   * 这里把所有 ${paperNo}、${paperCount} 换成数字，其余按纯文本转义，严格 CSP 下也能出页码，格式里的标签文字原样显示
   */
  private patchPaperNumber(hiprint: any) {
    const probe = new hiprint.PrintTemplate({
      template: { panels: [{ index: 0, width: 10, height: 10, printElements: [] }] }
    })
    // 页码格式化在纸张类上，纸张由面板的 createNewPage 创建
    const paper = probe.printPanels?.[0]?.createNewPage?.(0)
    const proto = paper && Object.getPrototypeOf(paper)
    if (!proto || typeof proto.formatPaperNumber !== 'function') {
      throw new HiprintRuntimeError('打印组件版本不符：未找到页码格式化入口，无法替换 eval')
    }
    proto.formatPaperNumber = function (paperNo: number, paperCount: number) {
      this.createWaterMark(false, paperNo, this.watermarkOptions)
      const format = this.paperNumberFormat || this.defaultPaperNumberFormat
      return formatPaperNumberText(String(format), paperNo, paperCount)
    }
  }

  /**
   * 图片元素写入改为安全赋值：上游把地址拼进 '<img src="' + 地址 + '">' 交给 .html()，
   * 再拼进 cssText 的 content:url("地址")。这里用属性赋值写 src，用 style.setProperty 写转义后的 url()，
   * 保持上游的显示效果（整图铺满、content 覆盖、object-fit、圆角）
   */
  private patchImage(hiprint: any) {
    const probe = new hiprint.PrintTemplate({
      template: {
        panels: [
          {
            index: 0,
            width: 10,
            height: 10,
            printElements: [
              {
                options: { left: 0, top: 0, width: 10, height: 10 },
                printElementType: { type: 'image', title: '' }
              }
            ]
          }
        ]
      }
    })
    const element = probe.printPanels?.[0]?.printElements?.[0]
    const proto = element && Object.getPrototypeOf(element)
    if (!proto || typeof proto.updateTargetImage !== 'function') {
      throw new HiprintRuntimeError(
        '打印组件版本不符：未找到图片元素的写入入口，无法安全写入图片地址'
      )
    }
    proto.updateTargetImage = function (target: any, _title: unknown, value: unknown) {
      const content = target.find('.hiprint-printElement-image-content')
      const src = typeof value === 'string' ? value : ''
      let img = content.find('img')
      if (!img.length) {
        const doc: Document = content[0]?.ownerDocument || document
        content.empty().append(doc.createElement('img'))
        img = content.find('img')
      }
      img.attr('src', src)
      const node: HTMLElement = img[0]
      node.style.cssText = 'width:100%;height:100%;'
      if (src.length) {
        node.style.setProperty('content', `url("${escapeCssString(src)}")`, 'important')
      }
      if (this.options.fit) {
        img.css('object-fit', this.options.fit)
      }
      if (this.options.borderRadius) {
        img.css('border-radius', this.options.borderRadius)
      }
    }
  }

  /**
   * 下载 PDF 前把图片地址转成 data URL：上游 PDF 栅格化（dom-to-image-more）用 XHR 内联图片，宿主 CSP connect-src 'none' 会拦下，图片丢失。
   * 这里只在本宿主 iframe 里按 img-src 允许的来源用 Image 加载，再画到 canvas 取 data URL，不发 XHR、fetch，不放宽 CSP；
   * 跨源图片需要对方返回 CORS 头才可读，读不到（加载失败、被 CSP 拦、画布被污染）的地址记入 failed，保持原样
   */
  async inlineImages(sources: string[], timeoutMs = 15000) {
    const win: any = await this.framePromise
    const images = new Map<string, string>()
    const failed: string[] = []
    for (const src of sources) {
      try {
        // srcdoc 文档的基准地址是主文档地址
        const url = new URL(src, window.location.href)
        const img: HTMLImageElement = new win.Image()
        if (url.origin !== window.location.origin) {
          img.crossOrigin = 'anonymous'
        }
        await new Promise<void>((resolve, reject) => {
          const timer = window.setTimeout(() => reject(new Error('timeout')), timeoutMs)
          img.onload = () => {
            window.clearTimeout(timer)
            resolve()
          }
          img.onerror = () => {
            window.clearTimeout(timer)
            reject(new Error('error'))
          }
          img.src = url.href
        })
        const canvas: HTMLCanvasElement = win.document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        canvas.getContext('2d')!.drawImage(img, 0, 0)
        images.set(src, canvas.toDataURL('image/png'))
      } catch {
        failed.push(src)
      }
    }
    return {
      images,
      failed
    }
  }

  /**
   * 把模板、数据复制进宿主 iframe 的对象体系：上游用 constructor === Array 判断批量（B:10688），
   * 主文档创建的数组在 iframe 里不相等，会被当成单条。模板与数据都是 JSON，用 iframe 自己的 JSON.parse 复制
   */
  adopt<T>(value: T): T {
    return this.window.JSON.parse(JSON.stringify(value))
  }

  /**
   * 复制打印数据进宿主 iframe，并让数组也能按 数组.字段 取首行：引擎按点分路径逐级取值（B:1121），
   * 数据里的明细是数组时，单值元素绑 明细.字段 取不到值。这里在 iframe 内的数组上补上首行的同名属性
   * （与数组自身属性、方法重名的跳过），表格仍按数组取全部行（引擎取表格数据时 JSON 复制，补的属性不进表格）。
   * 单条传对象；批量传数组，每条各补一次
   */
  adoptData<T>(value: T): T {
    const data: any = this.adopt(value)
    const isRecord = (item: unknown): item is Record<string, any> =>
      typeof item === 'object' && item !== null && !Array.isArray(item)
    const expose = (record: Record<string, any>) => {
      for (const item of Object.values(record)) {
        if (Array.isArray(item)) {
          const first = item[0]
          if (!isRecord(first)) {
            continue
          }
          for (const [key, firstValue] of Object.entries(first)) {
            if (!(key in item)) {
              item[key] = firstValue
            }
          }
        } else if (isRecord(item)) {
          expose(item)
        }
      }
    }
    if (Array.isArray(data)) {
      data.forEach((item) => isRecord(item) && expose(item))
    } else if (isRecord(data)) {
      expose(data)
    }
    return data
  }

  /** 预览容器（宿主 iframe 内） */
  get previewElement(): HTMLElement {
    return this.window.document.getElementById('aj-hiprint-preview')
  }

  /** 关闭：移除 iframe，事件与 DOM 一起回收 */
  destroy() {
    this.destroyed = true
    this.readyPromise = null
    this.loaded.clear()
    this.frame.remove()
  }
}
