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

export const defaultImageAccepts = ['bmp', 'gif', 'jpeg', 'jpg', 'png', 'svg', 'webp'] // 默认图片类型（扩展名）

const IMAGE_MIME_SUBTYPE_ALIASES: Record<string, string[]> = {
  apng: ['apng', 'png'],
  jpeg: ['jpeg', 'jpg'],
  pjpeg: ['jpeg', 'jpg'],
  'svg+xml': ['svg'],
  tiff: ['tif', 'tiff'],
  'x-icon': ['ico']
} // 图片 MIME 子类型对应的扩展名；未列出的按字面量比较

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
export const isImageFile = (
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

const AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'ogg', 'aac'] // 音频扩展名
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'ogg', 'mov'] // 视频扩展名

/** 获得 URL 中的文件扩展名（小写）；查询串不参与判断 */
const getUrlExtension = (url: null | string | undefined): string => {
  return getFileNameFromUrl(url).split('.').pop()?.toLowerCase() || ''
}

/** 判断 URL 是否为音频；ogg 同时可能是视频，需要区分时先判断音频 */
export const isAudioUrl = (url: null | string | undefined): boolean => {
  return AUDIO_EXTENSIONS.includes(getUrlExtension(url))
}

/** 判断 URL 是否为视频 */
export const isVideoUrl = (url: null | string | undefined): boolean => {
  return VIDEO_EXTENSIONS.includes(getUrlExtension(url))
}

const FILE_TYPE_ALIASES: Record<string, string[]> = {
  doc: ['docx'],
  ppt: ['pptx'],
  xls: ['xlsx']
} // 旧版 Office 扩展名同时放行对应的新版格式

/**
 * 判断文件是否为指定类型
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

/** 判断文件是否为 Excel：xls、xlsx */
export const isExcelFile = (file: File): boolean => {
  return checkFileType(file, ['xls'])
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

/**
 * 生成文件选择框的 accept 属性
 *
 * 扩展名（pdf、.PDF）统一转小写并补前导点，doc / xls / ppt 同时带上 docx / xlsx / pptx；
 * MIME（application/pdf、image/*）原样保留；空白项忽略，重复项去重；空数组返回空字符串，即不过滤
 */
export const getAcceptString = (accepts: string[]): string => {
  const result = accepts
    .map((accept) => String(accept).trim())
    .filter((accept) => !!accept)
    .flatMap((accept) => {
      if (accept.includes('/')) {
        return [accept]
      }
      const ext = accept.replace(/^\./, '').toLowerCase()
      return [ext, ...(FILE_TYPE_ALIASES[ext] || [])].map((type) => `.${type}`)
    })
  return [...new Set(result)].join(',')
}

/**
 * 格式化文件大小
 *
 * @param bytes 文件大小（字节）；空值、负数和非有限值返回空串，0 返回 0 B
 * @returns 不足 1 KB 显示整数字节，KB 及以上保留 2 位小数，如 512 B、1.50 KB
 */
export const formatFileSize = (bytes?: number | null): string => {
  if (bytes === undefined || bytes === null || !Number.isFinite(bytes) || bytes < 0) {
    return ''
  }
  const k = 1024
  if (bytes < k) {
    return `${Math.round(bytes)} B`
  }
  const unitArr = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), unitArr.length - 1)
  return `${(bytes / k ** index).toFixed(2)} ${unitArr[index]}`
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
  if (isImageFile(ext)) {
    return 'ep:picture'
  }
  return 'ep:document'
}
