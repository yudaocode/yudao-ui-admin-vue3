import type { SurveyFileAnswer } from '@/api/survey/types'

import type { SurveyRenderContext } from '../context'

import { onBeforeUnmount, shallowRef } from 'vue'

const PREVIEW_HOST = 'https://preview.invalid' // 保留域名，不会产生真实访问
const MAX_EDGE = 2560 // 压缩后的最长边，像素
const COMPRESS_SIZE = 1024 * 1024 // 超过该大小才压缩
const COMPRESS_TYPES = ['image/jpeg', 'image/webp'] // PNG 可能含透明通道，不压缩

/** 保存文件；预览时文件只留在当前页面 */
export function useFileSaver(context: SurveyRenderContext) {
  const localUrls = shallowRef(new Map<string, string>()) // 答案地址 → 页面内的临时地址

  /** 按当前模式上传或暂存文件 */
  async function upload(questionKey: string, file: File): Promise<SurveyFileAnswer> {
    if (context.uploadFile.value) {
      return await context.uploadFile.value(questionKey, file)
    }
    // 占位地址只能用于预览，不能进入真实答卷
    if (context.mode.value !== 'preview') {
      throw new Error(context.t('uploadUnsupported'))
    }
    return keepFile(file)
  }

  /** 保存文件并返回答案 */
  async function saveFile(questionKey: string, file: File): Promise<SurveyFileAnswer> {
    context.pendingUploads.value++
    try {
      const answer = await upload(questionKey, file)
      localUrls.value = new Map(localUrls.value).set(answer.url, URL.createObjectURL(file))
      return answer
    } finally {
      context.pendingUploads.value--
    }
  }

  /** 获取展示地址，优先使用页面内的临时地址 */
  function getFileUrl(url: string): string {
    return localUrls.value.get(url) ?? url
  }

  onBeforeUnmount(() => {
    localUrls.value.forEach((url) => URL.revokeObjectURL(url))
  })

  return {
    saveFile,
    getFileUrl
  }
}

/** 预览时生成占位地址，保留扩展名以通过类型校验 */
function keepFile(file: File): SurveyFileAnswer {
  const name = encodeURIComponent(file.name).replace(/'/g, '%27')
  return {
    name: file.name,
    url: `${PREVIEW_HOST}/${Date.now()}/${name}`,
    size: file.size
  }
}

/** 压缩大尺寸照片；无法解码或压缩后更大时返回原文件 */
export async function compressImage(file: File): Promise<File> {
  if (!COMPRESS_TYPES.includes(file.type) || file.size <= COMPRESS_SIZE) {
    return file
  }
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) {
    return file
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, file.type, 0.85))
  // 浏览器不支持编码该格式时会退回 PNG，与扩展名不符，不采用
  return blob && blob.type === file.type && blob.size < file.size
    ? new File([blob], file.name, { type: file.type })
    : file
}
