/** 从 URL 中提取文件名 */
export const getFileNameFromUrl = (url: string): string => {
  try {
    const urlObj = new URL(url)
    const pathname = urlObj.pathname
    const fileName = pathname.split('/').pop() || 'unknown'
    return decodeURIComponent(fileName)
  } catch {
    // 如果 URL 解析失败，尝试从字符串中提取
    const cleanUrl = url.split(/[?#]/)[0]
    const parts = cleanUrl.split('/')
    const fileName = parts[parts.length - 1] || 'unknown'
    try {
      return decodeURIComponent(fileName)
    } catch {
      return fileName
    }
  }
}

/** 获取文件扩展名 */
export const getFileExtension = (filename: string): string => {
  const cleanName = filename.split(/[?#]/)[0]
  return cleanName.split('.').pop()?.toLowerCase() || ''
}

/** 默认图片类型（扩展名） */
export const defaultImageAccepts = ['bmp', 'gif', 'jpeg', 'jpg', 'png', 'svg', 'webp']

/** 判断是否为图片 */
export const isImage = (filename: string): boolean => {
  const ext = getFileExtension(filename)
  return defaultImageAccepts.includes(ext)
}

/** 旧版 Office 扩展名同时放行对应的新版格式 */
const FILE_TYPE_ALIASES: Record<string, string[]> = {
  doc: ['docx'],
  ppt: ['pptx'],
  xls: ['xlsx']
}

/**
 * 判断文件是否为指定类型，与 Vben 的 checkFileType 同口径
 *
 * accepts 支持扩展名（pdf、.pdf、tar.gz）和 MIME（application/pdf、image/*），不区分大小写；
 * 扩展名按文件名结尾整段匹配，doc / xls / ppt 同时放行 docx / xlsx / pptx；为空时不限制
 */
export const checkFileType = (file: File, accepts: string[]): boolean => {
  if (!accepts || accepts.length === 0) {
    return true
  }
  const name = (file.name || '').toLowerCase()
  const mime = (file.type || '').toLowerCase()
  return accepts.some((accept) => {
    const item = String(accept).trim().toLowerCase()
    if (!item) {
      return false
    }
    // MIME：精确匹配，或 image/* 这类通配
    if (item.includes('/')) {
      return item.endsWith('/*') ? mime.startsWith(item.slice(0, -1)) : mime === item
    }
    // 扩展名：.pdf 与 pdf 等价
    const ext = item.startsWith('.') ? item.slice(1) : item
    return [ext, ...(FILE_TYPE_ALIASES[ext] || [])].some((type) => name.endsWith(`.${type}`))
  })
}

/** 生成文件选择框的 accept 属性：扩展名补前导点，并带上 checkFileType 放行的新版 Office 扩展名 */
export const getAcceptString = (accepts: string[]): string => {
  return accepts
    .map((accept) => String(accept).trim())
    .filter((accept) => !!accept)
    .flatMap((accept) => {
      if (accept.includes('/')) {
        return [accept]
      }
      const ext = accept.replace(/^\./, '')
      return [ext, ...(FILE_TYPE_ALIASES[ext.toLowerCase()] || [])].map((type) => `.${type}`)
    })
    .join(',')
}

/** 格式化文件大小 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/** 获取文件图标 */
export const getFileIcon = (filename: string): string => {
  const ext = getFileExtension(filename)
  if (isImage(ext)) {
    return 'ep:picture'
  }
  return 'ep:document'
}

/** 规范化为以 / 开头的 Web 文件路径 */
export const normalizeFilePath = (path?: string): string => {
  let normalizedPath = (path || '/').trim().replaceAll('\\', '/')
  if (!normalizedPath.startsWith('/')) {
    normalizedPath = '/' + normalizedPath
  }
  while (normalizedPath.includes('//')) {
    normalizedPath = normalizedPath.replaceAll('//', '/')
  }
  if (normalizedPath.length > 1) {
    normalizedPath = normalizedPath.replace(/\/$/, '')
  }
  return normalizedPath || '/'
}

const ACCEPT_EXTENSION_REGEX = /^\.[^./\\]+(\.[^./\\]+)*$/ // accept 扩展名项，如 .pdf、.tar.gz
const ACCEPT_MIME_REGEX = /^[\w.+-]+\/(\*|[\w.+-]+)$/ // accept MIME 项，如 image/png、image/*

/**
 * 判断文件是否符合 accept 配置
 *
 * 支持扩展名（.pdf）、MIME（image/png）、MIME 通配（image/*）和逗号分隔的多项，任一项匹配即通过，均不区分大小写；
 * 与浏览器 accept 一致，忽略无效项，为空、全部无效或包含 *\/* 时不限制
 */
export const isAcceptedFile = (file: File, accept?: string): boolean => {
  const items = (accept || '').split(',').map((item) => item.trim().toLowerCase())
  if (items.includes('*/*')) {
    return true
  }
  const rules = items.filter(
    (rule) => ACCEPT_EXTENSION_REGEX.test(rule) || ACCEPT_MIME_REGEX.test(rule)
  )
  if (rules.length === 0) {
    return true
  }
  const name = (file.name || '').toLowerCase()
  const type = (file.type || '').toLowerCase()
  return rules.some((rule) => {
    if (rule.startsWith('.')) {
      return name.endsWith(rule)
    }
    if (rule.endsWith('/*')) {
      return type.startsWith(rule.slice(0, -1))
    }
    return type === rule
  })
}
