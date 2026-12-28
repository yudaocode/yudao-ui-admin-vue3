import type { LmsFileSaveReqVO } from '@/api/lms/file'

import { getFileNameFromUrl } from '@/utils/file'

/** 根据文件访问地址构建附件，带出文件名与扩展名 */
export const buildAttachment = (url: string): LmsFileSaveReqVO => {
  const name = getFileNameFromUrl(url)
  const extension = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : ''
  return {
    url,
    name,
    extension
  }
}
