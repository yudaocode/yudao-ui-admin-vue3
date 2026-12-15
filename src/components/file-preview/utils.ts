/**
 * 文件预览纯工具：预览参数类型、文件类型与文件名解析、错误脱敏、受限格式、提示文案
 *
 * 引擎加载（注入脚本、超时重试、Promise 缓存）有副作用，单独放在 file-viewer.ts；
 * 组件内的挂载、清理、加载状态与 viewer 配置放在 use-file-viewer.ts
 */

// ========== 错误脱敏 ==========

/** 生成可写入控制台的错误描述：去掉其中的地址，避免泄露带签名或 token 的文件链接 */
export const describeErrorSafely = (error: unknown) => {
  const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  return text.replace(/\b(?:https?|blob|data):[^\s"'()<>]+/gi, '[url]').slice(0, 300)
}

// ========== 预览参数与文件类型 ==========

/** 自定义下载：由调用方重新校验权限并发起下载，viewer 不再下载内存中的副本 */
export type FilePreviewDownloadHandler = () => void | Promise<void>

/** 文件预览公共参数，供 FilePreviewDialog.open 使用 */
export interface FilePreviewOptions {
  /** 文件地址，需可被浏览器直接 fetch（公开地址或后端签发的临时地址） */
  url: string
  /** 文件名称，用于弹窗标题、类型识别和下载文件名 */
  fileName?: string
  /** 文件类型，支持扩展名（如 docx）或 MIME（如 application/pdf） */
  fileType?: string
  /** 是否允许下载、打印、导出 HTML，缺省不允许 */
  downloadable?: boolean
  /** 自定义下载，仅在 downloadable 为 true 时生效；缺省使用 viewer 内置下载 */
  downloadHandler?: FilePreviewDownloadHandler
}

/**
 * 受限预览（不可下载，或下载需由调用方重新校验）时不渲染的格式
 *
 * 邮件（eml、msg、mbox）预览内的附件下载不受下载权限控制，受限时与原组件一样展示不支持在线预览；
 * 可直接下载的场景（如文件管理）仍可预览邮件
 */
export const RESTRICTED_UNSUPPORTED_EXTENSIONS: ReadonlySet<string> = new Set([
  'eml',
  'msg',
  'mbox'
])

/** 常见 MIME 与扩展名的对应关系；viewer 的 type 只接受扩展名 */
const MIME_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.oasis.opendocument.text': 'odt',
  'application/vnd.oasis.opendocument.spreadsheet': 'ods',
  'application/vnd.oasis.opendocument.presentation': 'odp',
  'application/rtf': 'rtf',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
  'application/x-7z-compressed': '7z',
  'application/vnd.rar': 'rar',
  'application/x-rar-compressed': 'rar',
  'application/gzip': 'gz',
  'application/json': 'json',
  'application/xml': 'xml',
  'application/epub+zip': 'epub',
  'application/ofd': 'ofd',
  'message/rfc822': 'eml',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/bmp': 'bmp',
  'image/svg+xml': 'svg',
  'image/tiff': 'tiff',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'image/avif': 'avif',
  'text/plain': 'txt',
  'text/markdown': 'md',
  'text/csv': 'csv',
  'text/html': 'html',
  'text/xml': 'xml',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/aac': 'aac',
  'audio/flac': 'flac',
  'audio/mp4': 'm4a'
}

/** 从文件名或地址中截取扩展名，忽略查询参数和锚点 */
const getExtension = (value?: string) => {
  const path = (value || '').split(/[?#]/)[0]
  const name = path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1)
  const index = name.lastIndexOf('.')
  return index > 0
    ? name
        .slice(index + 1)
        .trim()
        .toLowerCase()
    : ''
}

/**
 * 解析文件扩展名
 *
 * 优先级：扩展名形式的 fileType > 文件名 > MIME 映射 > 地址。
 * 都无法识别时返回空字符串，交给 viewer 自行识别并展示不支持提示。
 */
export const resolveFileExtension = (fileName?: string, fileType?: string, url?: string) => {
  const declaredType = (fileType || '').trim().toLowerCase().replace(/^\./, '')
  if (declaredType && !declaredType.includes('/')) {
    return declaredType
  }
  const mimeType = declaredType.split(';')[0].trim()
  return getExtension(fileName) || MIME_EXTENSIONS[mimeType] || getExtension(url)
}

/** 解析展示和下载使用的文件名：缺少扩展名时补齐，避免下载文件无法打开 */
export const resolveFileName = (extension: string, fileName?: string, url?: string) => {
  const urlPath = (url || '').split(/[?#]/)[0]
  let name = (fileName || '').trim()
  if (!name) {
    const urlName = urlPath.slice(urlPath.lastIndexOf('/') + 1)
    try {
      name = decodeURIComponent(urlName)
    } catch {
      name = urlName
    }
  }
  if (!name) {
    name = 'file'
  }
  return extension && !getExtension(name) ? `${name}.${extension}` : name
}

// ========== 提示文案 ==========

/** 预览组件自身的提示文案，跟随项目语言（zh-CN / en） */
export const FILE_PREVIEW_MESSAGES = {
  'zh-CN': {
    dialogTitle: '文件预览',
    empty: '暂无可预览的文件',
    engineLoading: '正在加载预览组件…',
    engineErrorTitle: '预览组件加载失败',
    engineErrorTimeout: '预览组件加载超时，请检查网络后重试',
    engineErrorNetwork: '无法获取预览组件，请检查网络或静态资源配置后重试',
    engineErrorInvalid: '预览组件资源不完整，请检查静态资源配置后重试',
    engineErrorInit: '预览组件初始化失败，请重试；仍失败时请刷新页面',
    loadErrorTitle: '文件加载失败',
    loadErrorMessage: '文件地址可能已失效或网络异常，请重试',
    unsupportedTitle: '当前文件格式暂不支持在线预览',
    unsupportedDownloadable: '可使用页面提供的下载功能查看',
    unsupportedNoPermission: '当前账号没有下载权限',
    retry: '重试'
  },
  en: {
    dialogTitle: 'File Preview',
    empty: 'No file to preview',
    engineLoading: 'Loading the preview component…',
    engineErrorTitle: 'Failed to load the preview component',
    engineErrorTimeout: 'Loading the preview component timed out. Check the network and retry.',
    engineErrorNetwork:
      'Unable to fetch the preview component. Check the network or static asset configuration and retry.',
    engineErrorInvalid:
      'The preview component assets are incomplete. Check the static asset configuration and retry.',
    engineErrorInit:
      'Failed to initialize the preview component. Retry, or refresh the page if it keeps failing.',
    loadErrorTitle: 'Failed to load the file',
    loadErrorMessage: 'The file link may have expired or the network is unavailable. Please retry.',
    unsupportedTitle: 'Online preview is not available for this file format',
    unsupportedDownloadable: 'Use the download option on this page to view it.',
    unsupportedNoPermission: 'Your account does not have download permission.',
    retry: 'Retry'
  }
}

export type FilePreviewMessages = (typeof FILE_PREVIEW_MESSAGES)['zh-CN']

/** 是否为英文界面：项目语言为 en，也兼容 en-US 等 en 开头的值 */
export const isEnglishLocale = (locale?: string) =>
  !!locale && locale.toLowerCase().startsWith('en')

/** 按项目语言获取提示文案 */
export const getFilePreviewMessages = (locale?: string): FilePreviewMessages =>
  isEnglishLocale(locale) ? FILE_PREVIEW_MESSAGES.en : FILE_PREVIEW_MESSAGES['zh-CN']
