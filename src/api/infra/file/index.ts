import request from '@/config/axios'

/** 文件分页 Request VO */
export interface FilePageReqVO extends PageParam {
  path?: string // 文件路径，模糊匹配
  type?: string // 文件类型，模糊匹配
  createTime?: string[] // 创建时间
}

/** 文件创建 Request VO */
export interface FileCreateReqVO {
  configId: number // 文件配置编号
  path: string // 文件路径
  name: string // 原文件名
  url: string // 文件 URL
  type?: string // 文件 MIME 类型
  size?: number // 文件大小
}

/** 文件 Response VO */
export interface FileRespVO {
  id: number // 文件编号
  configId: number // 配置编号
  path: string // 文件路径
  name: string // 原文件名
  url: string // 文件 URL
  type?: string // 文件 MIME 类型
  size: number // 文件大小
  createTime: Date // 创建时间
}

/** 文件预签名地址 Response VO */
export interface FilePresignedUrlRespVO {
  configId: number // 文件配置编号
  uploadUrl: string // 文件上传 URL
  url: string // 文件 URL
  path: string // 文件路径
}

/** 查询文件分页 */
export const getFilePage = async (params: FilePageReqVO) => {
  return await request.get<PageResult<FileRespVO[]>>({ url: '/infra/file/page', params })
}

/** 删除文件 */
export const deleteFile = async (id: number) => {
  return await request.delete<boolean>({ url: '/infra/file/delete?id=' + id })
}

/** 批量删除文件 */
export const deleteFileList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/infra/file/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 查询文件预签名地址 */
export const getFilePresignedUrl = async (name: string, directory?: string) => {
  return await request.get<FilePresignedUrlRespVO>({
    url: '/infra/file/presigned-url',
    params: { name, directory }
  })
}

/** 新增文件 */
export const createFile = async (data: FileCreateReqVO) => {
  return await request.post<number>({ url: '/infra/file/create', data })
}

/** 上传文件 */
export const updateFile = (data: any, onUploadProgress?: Function) => {
  return request.upload({ url: '/infra/file/upload', data, onUploadProgress })
}
