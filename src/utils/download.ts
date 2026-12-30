interface DownloadOptions<T = string> {
  fileName?: string
  source: T
  target?: string
}

const DEFAULT_FILENAME = 'downloaded_file'

/** 按指定 MIME 重新包装为 Blob 后下载 */
const downloadByMimeType = (data: Blob, fileName: string, mimeType: string) => {
  downloadFileFromBlobPart({ fileName, source: new Blob([data], { type: mimeType }) })
}

const download = {
  /** 下载文件 */
  file: (data: Blob, fileName: string, mimeType = 'application/octet-stream') => {
    downloadByMimeType(data, fileName, mimeType)
  },
  // 下载 Excel 方法
  excel: (data: Blob, fileName: string) => {
    downloadByMimeType(data, fileName, 'application/vnd.ms-excel')
  },
  // 下载 Word 方法
  word: (data: Blob, fileName: string) => {
    downloadByMimeType(
      data,
      fileName,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
  },
  // 下载 Zip 方法
  zip: (data: Blob, fileName: string) => {
    downloadByMimeType(data, fileName, 'application/zip')
  },
  // 下载 Json 方法
  json: (data: Blob, fileName: string) => {
    downloadByMimeType(data, fileName, 'application/json')
  },
  // 下载 PPTX 方法
  pptx: (data: Blob, fileName: string) => {
    downloadByMimeType(
      data,
      fileName,
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    )
  },
  // 下载 PDF 方法
  pdf: (data: Blob, fileName: string) => {
    downloadByMimeType(data, fileName, 'application/pdf')
  }
}

export default download

/**
 * 通过 URL 下载文件，支持跨域
 *
 * 同源、blob: 与 data: 地址按 download 属性直接下载，不打开新窗口；跨域地址的 download 属性会被浏览器忽略，
 * 此时按 target 打开（默认新窗口，带 noopener），不替换当前页面。不释放调用方传入的 blob: 地址
 * @throws {Error} - 地址为空或无法解析时抛出错误
 */
export async function downloadFileFromUrl({
  fileName,
  source,
  target = '_blank'
}: DownloadOptions): Promise<void> {
  if (!source || typeof source !== 'string') {
    throw new Error('Invalid URL.')
  }
  let url: URL
  try {
    url = new URL(source, window.location.href)
  } catch {
    throw new Error('Invalid URL.')
  }

  const link = document.createElement('a')
  link.href = source
  link.download = resolveFileName(source, fileName)
  link.style.display = 'none'
  if (!['blob:', 'data:'].includes(url.protocol) && url.origin !== window.location.origin) {
    link.target = target
    link.rel = 'noopener'
  }
  document.body.append(link)
  link.click()
  link.remove()
}

/**
 * 下载图片（允许跨域）
 * @param url - 图片 URL
 * @param canvasWidth - 画布宽度
 * @param canvasHeight - 画布高度
 * @param drawWithImageSize - 将图片绘制在画布上时带上图片的宽高值, 默认是要带上的
 */
export function downloadImageByCanvas({
  url,
  canvasWidth,
  canvasHeight,
  drawWithImageSize = true
}: {
  canvasHeight?: number
  canvasWidth?: number
  drawWithImageSize?: boolean
  url: string
}) {
  const image = new Image()
  image.setAttribute('crossOrigin', 'anonymous') // 跨域图片按 CORS 加载，否则画布被污染、无法导出
  image.src = url
  image.addEventListener('load', () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvasWidth || image.width
    canvas.height = canvasHeight || image.height
    const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
    ctx?.clearRect(0, 0, canvas.width, canvas.height)
    if (drawWithImageSize) {
      ctx.drawImage(image, 0, 0, image.width, image.height)
    } else {
      ctx.drawImage(image, 0, 0)
    }
    triggerDownload(canvas.toDataURL('image/png'), 'image.png')
  })
}

/**
 * 下载文件，支持 Blob、字符串和其他 BlobPart 类型
 */
export function downloadFileFromBlobPart({
  fileName = DEFAULT_FILENAME,
  source
}: DownloadOptions<BlobPart>): void {
  // 如果 data 不是 Blob，则转换为 Blob
  const blob =
    source instanceof Blob ? source : new Blob([source], { type: 'application/octet-stream' })

  // 创建对象 URL 并触发下载
  const url = URL.createObjectURL(blob)
  triggerDownload(url, fileName)
}

/**
 * @description: base64 to blob
 */
export function dataUrlToBlob(base64Buf: string): Blob {
  const arr = base64Buf.split(',')
  const typeItem = arr[0]
  const dataItem = arr[1]
  if (!typeItem || !dataItem) {
    throw new Error('无效的 base64 数据')
  }

  const mime = typeItem.match(/:(.*?);/)?.[1]
  if (!mime) {
    throw new Error('无法解析 base64 类型信息')
  }

  const bstr = window.atob(dataItem)
  let n = bstr.length
  const u8arr = new Uint8Array(n)
  while (n--) {
    u8arr[n] = bstr.codePointAt(n) ?? 0
  }
  return new Blob([u8arr], { type: mime })
}

/**
 * 将 Base64 字符串转换为文件对象
 * @param base64 - Base64 字符串
 * @param fileName - 文件名
 * @returns File 对象
 */
export function base64ToFile(base64: string, fileName: string): File {
  // 输入验证
  if (!base64 || typeof base64 !== 'string') {
    throw new Error('base64 参数必须是非空字符串')
  }

  // 将 base64 按照逗号进行分割，将前缀与后续内容分隔开
  const data = base64.split(',')
  if (data.length !== 2 || !data[0] || !data[1]) {
    throw new Error('无效的 base64 格式')
  }

  // 利用正则表达式从前缀中获取类型信息（image/png、image/jpeg、image/webp等）
  const typeMatch = data[0].match(/:(.*?);/)
  if (!typeMatch || !typeMatch[1]) {
    throw new Error('无法解析 base64 类型信息')
  }
  const type = typeMatch[1]

  // 从类型信息中获取具体的文件格式后缀（png、jpeg、webp）
  const typeParts = type.split('/')
  if (typeParts.length !== 2 || !typeParts[1]) {
    throw new Error('无效的 MIME 类型格式')
  }
  const suffix = typeParts[1]

  try {
    // 使用 atob() 对 base64 数据进行解码，结果是一个文件数据流以字符串的格式输出
    const bstr = window.atob(data[1])

    // 获取解码结果字符串的长度
    const n = bstr.length
    // 根据解码结果字符串的长度创建一个等长的整型数字数组
    const u8arr = new Uint8Array(n)

    // 优化的 Uint8Array 填充逻辑
    for (let i = 0; i < n; i++) {
      // 使用 charCodeAt() 获取字符对应的字节值（Base64 解码后的字符串是字节级别的）
      u8arr[i] = bstr.codePointAt(i) ?? 0
    }

    // 返回 File 文件对象
    return new File([u8arr], `${fileName}.${suffix}`, { type })
  } catch (error) {
    throw new Error(`Base64 解码失败: ${error instanceof Error ? error.message : '未知错误'}`, {
      cause: error
    })
  }
}

/**
 * 通用下载触发函数
 * @param href - 文件下载的 URL
 * @param fileName - 下载文件的名称，如果未提供则自动识别
 * @param revokeDelay - 清理 URL 的延迟时间 (毫秒)
 */
function triggerDownload(href: string, fileName: string | undefined, revokeDelay: number = 100) {
  const finalFileName = fileName || DEFAULT_FILENAME

  const link = document.createElement('a')
  link.href = href
  link.download = finalFileName
  link.style.display = 'none'

  if (link.download === undefined) {
    link.setAttribute('target', '_blank')
  }

  document.body.append(link)
  link.click()
  link.remove()

  // 清理临时 URL 以释放内存
  setTimeout(() => URL.revokeObjectURL(href), revokeDelay)
}

/**
 * 解析下载文件名：显式传入优先，其次取 URL 路径的最后一段，都没有则用默认名
 * @param url - 文件地址，data url 不携带文件名信息
 * @param fileName - 调用方显式指定的文件名
 */
function resolveFileName(url: string, fileName?: string): string {
  if (fileName) {
    return fileName
  }
  // data: 的"路径"是文件内容本身，不能当文件名，否则编码串会溜进下载名
  if (url.startsWith('data:')) {
    return DEFAULT_FILENAME
  }
  // 查询串与锚点不属于文件名；签名链接普遍带 ?token=...
  const path = url.split('#')[0]?.split('?')[0] ?? ''
  const lastSegment = path.slice(path.lastIndexOf('/') + 1)
  try {
    return decodeURIComponent(lastSegment) || DEFAULT_FILENAME
  } catch {
    // 非法百分号转义序列，退回原始片段
    return lastSegment || DEFAULT_FILENAME
  }
}
