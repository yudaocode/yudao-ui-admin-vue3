/**
 * Luckysheet 资源包的地址解析、清单拉取，以及 iframe 的 srcdoc 生成。本文件不碰宿主页面的 DOM，也不产生任何全局变量。
 *
 * 资源包不随前端发布，由部署方放到 CDN 或独立的静态服务器上，地址通过构建变量
 * VITE_AJREPORT_LUCKYSHEET_BASE_URL 配置（部署必填，没有默认值）：
 * 1. 资源包是带 manifest.json 完整性清单的整个目录，子目录结构与文件内容都不能改，否则 SRI 校验失败；
 * 2. 资源服务器必须对整个目录返回 Access-Control-Allow-Origin（* 或管理后台的源）；
 * 3. 宿主页面如果自己设置了 CSP，srcdoc iframe 会继承它，要在宿主 CSP 里放行资源服务器的源。
 */

/** 未配置资源地址时的提示 */
export const LUCKYSHEET_BASE_URL_MISSING =
  '未配置 Luckysheet 资源地址：请部署方把资源包放到 CDN 或静态服务器，设置 VITE_AJREPORT_LUCKYSHEET_BASE_URL 后重新构建前端'

/** 资源包清单里的文件项 */
export interface LuckysheetManifestFile {
  size: number
  integrity: string
}

/** 资源包清单（manifest.json） */
export interface LuckysheetManifest {
  version: string
  source: { repo: string; commit: string; path: string }
  patches: { file: string; from: string; to: string }[]
  files: Record<string, LuckysheetManifestFile>
}

/** 需要加载的静态资源（路径相对资源根） */
export interface LuckysheetAsset {
  path: string
  integrity: string
}

/**
 * 页面里按顺序静态加载的样式与脚本（顺序同源 AJUI/index.html）。
 * 图表插件依赖（vue、vuex、element-ui、echarts、chartmix 及其样式）由 Luckysheet 自己在 create({ plugins: ['chart'] })
 * 时动态加载，不在此列；它们的完整性校验由 buildLuckysheetSrcdoc 里的引导脚本补上。
 */
export const LUCKYSHEET_STYLES = [
  'plugins/css/pluginsCss.css',
  'plugins/plugins.css',
  'css/luckysheet.css',
  'assets/iconfont/iconfont.css'
]
export const LUCKYSHEET_SCRIPTS = [
  'plugins/js/plugin.js',
  'luckysheet.umd.js',
  'luckyexcel.umd.js'
]

/**
 * 解析资源根的绝对地址，结果以 / 结尾（配置里末尾不带 / 时在这里补上）。规则：
 * - 未配置：返回空串，由 loadLuckysheetManifest 给出明确的配置错误，不再回落到同源目录；
 * - 带协议或以 // 开头：CDN 或独立的静态服务器，原样使用；
 * - 其他以 / 开头：站点根路径，原样使用；
 * - 其他相对路径：相对 BASE_URL。
 */
export const resolveLuckysheetBaseUrl = (
  raw: string | undefined = import.meta.env.VITE_AJREPORT_LUCKYSHEET_BASE_URL,
  appBase: string = import.meta.env.BASE_URL || '/',
  pageUrl: string = window.location.href
): string => {
  const withSlash = (value: string) => (value.endsWith('/') ? value : value + '/')
  const appBaseWithSlash = withSlash(appBase)
  let value = (raw ?? '').trim()
  if (!value) {
    return ''
  }
  if (!/^([a-z][a-z0-9+.-]*:)?\/\//i.test(value) && !value.startsWith('/')) {
    value = appBaseWithSlash + value
  }
  return withSlash(new URL(value, pageUrl).href)
}

const manifestCache = new Map<string, Promise<LuckysheetManifest>>()

/** 拉取并缓存 manifest.json；失败时不缓存，下次重试。baseUrl 为空表示未配置资源地址 */
export const loadLuckysheetManifest = (baseUrl: string): Promise<LuckysheetManifest> => {
  if (!baseUrl) {
    return Promise.reject(new Error(LUCKYSHEET_BASE_URL_MISSING))
  }
  let cached = manifestCache.get(baseUrl)
  if (!cached) {
    cached = (async () => {
      const response = await fetch(baseUrl + 'manifest.json', {
        credentials: 'omit',
        cache: 'no-cache',
        referrerPolicy: 'no-referrer'
      })
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      const manifest = (await response.json()) as LuckysheetManifest
      if (!manifest || typeof manifest !== 'object' || !manifest.files) {
        throw new Error('manifest.json 格式不正确')
      }
      return manifest
    })()
    manifestCache.set(baseUrl, cached)
    cached.catch(() => manifestCache.delete(baseUrl))
  }
  return cached
}

const requireIntegrity = (manifest: LuckysheetManifest, path: string): LuckysheetAsset => {
  const integrity = manifest.files[path]?.integrity
  if (!integrity) {
    throw new Error(`资源清单里缺少 ${path}`)
  }
  return { path, integrity }
}

/** 按顺序要加载的样式与脚本及各自的完整性值 */
export const getLuckysheetAssetList = (manifest: LuckysheetManifest) => ({
  styles: LUCKYSHEET_STYLES.map((path) => requireIntegrity(manifest, path)),
  scripts: LUCKYSHEET_SCRIPTS.map((path) => requireIntegrity(manifest, path))
})

const escapeAttr = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

/** 生成 CSP nonce（仅用于 srcdoc 里那一段内联引导脚本） */
export const createNonce = (): string => {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes))
}

/**
 * iframe 内的 Content-Security-Policy。来源一律限制在资源根所在的源（origin）：
 * - script-src：资源根的源 + 引导脚本的 nonce。'unsafe-eval' 不能去：Luckysheet 用 new Function 解析公式与
 *   JSON 参数，图表插件里的 Vue 2 完整版用 new Function 编译模板；
 * - style-src：资源根的源 + 'unsafe-inline'。Luckysheet 与 jQuery 大量通过 style 属性和内联 <style> 设置样式，
 *   去掉会让表格错位；
 * - font-src / img-src：资源根的源 + data:（图标字体与内置图片是 data URI）；img-src 另允许 blob:（导入 xlsx 的图片、截图）；
 * - worker-src：data:。Luckysheet 的深拷贝 Worker 用 data: URL 创建（非 IE 路径），不含网络访问，data: Worker 为不透明
 *   源，所以资源根跨源（CDN）时它也不受影响；不放开会让它的异步错误路径生效；
 * - connect-src：只允许资源根的源（Luckysheet 在本场景不发请求）；
 * - default-src、frame-src、object-src、form-action：none；base-uri：资源根的源（只为允许 srcdoc 里的 <base>）。
 */
export const buildLuckysheetCsp = (baseUrl: string, nonce: string): string => {
  const origin = new URL(baseUrl).origin
  return [
    `default-src 'none'`,
    `script-src ${origin} 'nonce-${nonce}' 'unsafe-eval'`,
    `style-src ${origin} 'unsafe-inline'`,
    `font-src ${origin} data:`,
    `img-src ${origin} data: blob:`,
    `worker-src data:`,
    `connect-src ${origin}`,
    `frame-src 'none'`,
    `object-src 'none'`,
    `form-action 'none'`,
    `base-uri ${origin}`
  ].join('; ')
}

/**
 * 引导脚本（运行在 iframe 内，nonce 放行），只做两件事，都只影响 iframe 自己的 window：
 * 1. 给 Luckysheet 动态加载图表插件依赖时创建的 <script>/<link> 补上 integrity 与 crossorigin：它的加载函数
 *    通过 setAttribute('src'|'href', ...) 设置地址，且不支持传 integrity；这里按清单里的地址查表补上，
 *    于是动态加载的脚本样式同样做完整性校验；
 * 2. 把资源加载失败（脚本、样式的 error 事件，含完整性校验失败）记进 window.__ajLoadErrors，
 *    并回调 window.__ajOnLoadError（由宿主在 iframe 加载后挂上）。
 */
const buildBootstrapScript = (sri: Record<string, string>): string => {
  // JSON 里的 < 转义，避免提前结束 <script>
  const sriJson = JSON.stringify(sri).replace(/</g, '\\u003c')
  return `(function () {
  var SRI = ${sriJson};
  var originalSetAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    var result = originalSetAttribute.apply(this, arguments);
    if ((name === 'src' || name === 'href') && (this.tagName === 'SCRIPT' || this.tagName === 'LINK')) {
      try {
        var integrity = SRI[new URL(String(value), document.baseURI).href];
        if (integrity) {
          originalSetAttribute.call(this, 'integrity', integrity);
          originalSetAttribute.call(this, 'crossorigin', 'anonymous');
        }
      } catch (e) {}
    }
    return result;
  };
  window.__ajLoadErrors = [];
  window.addEventListener('error', function (event) {
    var target = event.target;
    if (target && (target.tagName === 'SCRIPT' || target.tagName === 'LINK')) {
      var url = target.src || target.href || '';
      window.__ajLoadErrors.push(url);
      if (typeof window.__ajOnLoadError === 'function') window.__ajOnLoadError(url);
    }
  }, true);
})();`
}

export interface BuildSrcdocOptions {
  /** 资源根的绝对地址，以 / 结尾 */
  baseUrl: string
  manifest: LuckysheetManifest
  /** CSP nonce，缺省时现生成 */
  nonce?: string
}

/** 生成 iframe 的 srcdoc（纯函数，除 nonce 缺省时取随机数外无副作用） */
export const buildLuckysheetSrcdoc = ({
  baseUrl,
  manifest,
  nonce = createNonce()
}: BuildSrcdocOptions): string => {
  const { styles, scripts } = getLuckysheetAssetList(manifest)
  // 动态加载用的查表：清单里全部文件的绝对地址 -> integrity
  const sri: Record<string, string> = {}
  for (const [path, file] of Object.entries(manifest.files)) {
    sri[new URL(path, baseUrl).href] = file.integrity
  }
  const links = styles
    .map(
      (asset) =>
        `<link rel="stylesheet" href="${escapeAttr(asset.path)}" integrity="${escapeAttr(asset.integrity)}" crossorigin="anonymous">`
    )
    .join('\n')
  const scriptTags = scripts
    .map(
      (asset) =>
        `<script src="${escapeAttr(asset.path)}" integrity="${escapeAttr(asset.integrity)}" crossorigin="anonymous"></script>`
    )
    .join('\n')
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${escapeAttr(buildLuckysheetCsp(baseUrl, nonce))}">
<base href="${escapeAttr(baseUrl)}">
<style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden}#luckysheet{position:absolute;margin:0;padding:0;left:0;top:0;right:0;bottom:0}</style>
${links}
<script nonce="${escapeAttr(nonce)}">${buildBootstrapScript(sri)}</script>
${scriptTags}
</head>
<body>
<div id="luckysheet"></div>
</body>
</html>`
}
