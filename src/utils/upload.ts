/**
 * 根据支持的文件类型生成 accept 属性值
 *
 * @param supportedFileTypes 支持的文件类型数组，如 ['PDF', 'DOC', 'DOCX']
 * @returns 用于文件上传组件 accept 属性的字符串
 */
export const generateAcceptedFileTypes = (supportedFileTypes: string[]): string => {
  const allowedExtensions = supportedFileTypes.map((ext) => ext.toLowerCase())
  const mimeTypes: string[] = []

  // 添加常见的 MIME 类型映射
  if (allowedExtensions.includes('txt')) {
    mimeTypes.push('text/plain')
  }
  if (allowedExtensions.includes('pdf')) {
    mimeTypes.push('application/pdf')
  }
  if (allowedExtensions.includes('html') || allowedExtensions.includes('htm')) {
    mimeTypes.push('text/html')
  }
  if (allowedExtensions.includes('csv')) {
    mimeTypes.push('text/csv')
  }
  if (allowedExtensions.includes('xlsx') || allowedExtensions.includes('xls')) {
    mimeTypes.push(
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )
  }
  if (allowedExtensions.includes('docx') || allowedExtensions.includes('doc')) {
    mimeTypes.push(
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
  }
  if (allowedExtensions.includes('pptx') || allowedExtensions.includes('ppt')) {
    mimeTypes.push(
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    )
  }
  if (allowedExtensions.includes('xml')) {
    mimeTypes.push('application/xml', 'text/xml')
  }
  if (allowedExtensions.includes('md') || allowedExtensions.includes('markdown')) {
    mimeTypes.push('text/markdown')
  }
  if (allowedExtensions.includes('epub')) {
    mimeTypes.push('application/epub+zip')
  }
  if (allowedExtensions.includes('eml')) {
    mimeTypes.push('message/rfc822')
  }
  if (allowedExtensions.includes('msg')) {
    mimeTypes.push('application/vnd.ms-outlook')
  }

  // 添加文件扩展名
  const extensions = allowedExtensions.map((ext) => `.${ext}`)

  return [...mimeTypes, ...extensions].join(',')
}

/**
 * 从 URL 中提取文件名
 *
 * @param url 文件 URL
 * @returns 文件名，如果无法提取则返回 'unknown'
 */
export const getFileNameFromUrl = (url: null | string | undefined): string => {
  // 处理空值
  if (!url) {
    return 'unknown'
  }

  try {
    const urlObj = new URL(url)
    const pathname = urlObj.pathname
    const fileName = pathname.split('/').pop() || 'unknown'
    return decodeURIComponent(fileName)
  } catch {
    // 如果 URL 解析失败，尝试从字符串中提取
    const cleanUrl = url.split(/[?#]/)[0] || ''
    const parts = cleanUrl.split('/')
    const fileName = parts[parts.length - 1] || 'unknown'
    try {
      return decodeURIComponent(fileName)
    } catch {
      return fileName
    }
  }
}

/** 默认图片类型（扩展名） */
export const defaultImageAccepts = ['bmp', 'gif', 'jpeg', 'jpg', 'png', 'svg', 'webp']

/** 图片类 MIME 子类型到扩展名的别名；未列出的子类型按字面量与扩展名比较 */
const IMAGE_MIME_SUBTYPE_ALIASES: Record<string, string[]> = {
  apng: ['apng', 'png'],
  jpeg: ['jpeg', 'jpg'],
  pjpeg: ['jpeg', 'jpg'],
  'svg+xml': ['svg'],
  tiff: ['tif', 'tiff'],
  'x-icon': ['ico']
}

/** 判断 MIME 子类型是否与文件扩展名匹配；image/* 限定为已知图片扩展名 */
const matchMimeSubtype = (subtype: string, ext: string): boolean => {
  if (subtype === '*') {
    return defaultImageAccepts.includes(ext)
  }
  const aliases = IMAGE_MIME_SUBTYPE_ALIASES[subtype]
  return aliases ? aliases.includes(ext) : subtype === ext
}

/**
 * 判断文件是否为图片
 *
 * @param filename 文件名；URL 先用 getFileNameFromUrl 取出文件名，查询串不参与判断
 * @param accepts 支持的文件类型，兼容 MIME（如 image/png）、.ext（如 .png）与纯后缀（如 png）
 * @returns 是否为图片
 */
export const isImage = (
  filename: null | string | undefined,
  accepts: string[] = defaultImageAccepts
): boolean => {
  if (!filename || accepts.length === 0) {
    return false
  }
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  if (!ext) {
    return false
  }
  return accepts.some((accept) => {
    const lower = accept.toLowerCase()
    // MIME 类型，例如 image/png ；image/* 仅放行已知图片扩展
    if (lower.includes('/')) {
      const subtype = lower.split('/').pop() || ''
      return matchMimeSubtype(subtype, ext)
    }
    // 以点号开头的扩展名，例如 .png
    if (lower.startsWith('.')) {
      return lower.slice(1) === ext
    }
    // 纯后缀
    return lower === ext
  })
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
 * 扩展名按文件名结尾整段匹配，doc / xls / ppt 同时放行 docx / xlsx / pptx；
 * MIME 按文件 MIME 匹配，浏览器给不出 MIME 时按扩展名推断；为空时不限制
 */
export const checkFileType = (file: File, accepts: string[]): boolean => {
  if (!accepts || accepts.length === 0) {
    return true
  }
  const name = (file.name || '').toLowerCase()
  const fileExt = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : ''
  const mime = (file.type || '').toLowerCase()
  return accepts.some((accept) => {
    const item = String(accept).trim().toLowerCase()
    if (!item) {
      return false
    }
    // MIME：精确匹配，或 image/* 这类通配；拿不到 MIME 时按扩展名推断
    if (item.includes('/')) {
      if (mime) {
        return item.endsWith('/*') ? mime.startsWith(item.slice(0, -1)) : mime === item
      }
      const [major, subtype = ''] = item.split('/')
      if (subtype === '*' && major !== 'image') {
        return false
      }
      return !!fileExt && matchMimeSubtype(subtype, fileExt)
    }
    // 扩展名：.pdf 与 pdf 等价
    const ext = item.startsWith('.') ? item.slice(1) : item
    return [ext, ...(FILE_TYPE_ALIASES[ext] || [])].some((type) => name.endsWith(`.${type}`))
  })
}

/** 判断文件大小是否在上限内：maxSize 单位 MB，等于上限放行，不传或非正数不限制 */
export const checkFileSize = (file: { size?: number }, maxSize?: number): boolean => {
  if (!maxSize || maxSize <= 0 || file.size === undefined) {
    return true
  }
  return file.size / 1024 / 1024 <= maxSize
}

/** 获得上传数量上限：不传、非正数或 Infinity 不限制，返回 undefined */
export const getUploadLimit = (maxNumber?: number): number | undefined => {
  return maxNumber && maxNumber > 0 && Number.isFinite(maxNumber) ? maxNumber : undefined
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

/**
 * 格式化文件大小
 *
 * @param bytes 文件大小（字节）
 * @param digits 保留的小数位，末尾的 0 会去掉
 * @returns 格式化后的文件大小字符串
 */
export const formatFileSize = (bytes: number, digits = 2): string => {
  if (bytes === 0) {
    return '0 B'
  }
  const k = 1024
  const unitArr = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  const index = Math.floor(Math.log(bytes) / Math.log(k))
  return `${Number.parseFloat((bytes / k ** index).toFixed(digits))} ${unitArr[index]}`
}

/**
 * 获取文件图标（Element Plus 图标，项目离线图标集内可用）
 *
 * @param filename 文件名
 * @returns 图标名称
 */
export const getFileIcon = (filename: null | string | undefined): string => {
  if (!filename) {
    return 'ep:document'
  }
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  if (isImage(ext)) {
    return 'ep:picture'
  }
  return 'ep:document'
}
