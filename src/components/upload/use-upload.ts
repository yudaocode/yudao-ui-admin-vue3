import type { AxiosProgressEvent, AxiosRequestConfig } from 'axios'
import type { UploadProgressEvent, UploadRequestHandler } from 'element-plus'

import axios from 'axios'

import * as FileApi from '@/api/infra/file'

/** 上传进度回调，与 Axios 的 onUploadProgress 一致 */
export type UploadProgressHandler = AxiosRequestConfig['onUploadProgress']

/**
 * 获得上传 URL
 */
export const getUploadUrl = (): string => {
  return import.meta.env.VITE_BASE_URL + import.meta.env.VITE_API_URL + '/infra/file/upload'
}

/**
 * @param directory 上传目录
 * @param waitForFileRecord 前端直连上传时，等文件信息登记到后端（/infra/file/create）成功后才返回，登记失败按上传失败处理；
 *                          上传后马上查文件列表的调用方需要开启。默认不等待，后端上传模式不受影响
 */
export const useUpload = (
  directory?: string,
  { waitForFileRecord = false }: { waitForFileRecord?: boolean } = {}
) => {
  // 后端上传地址
  const uploadUrl = getUploadUrl()
  // 是否使用前端直连上传
  const isClientUpload = UPLOAD_TYPE.CLIENT === import.meta.env.VITE_UPLOAD_TYPE
  // 自定义上传方法：两种模式都返回文件访问地址，并透传上传进度
  const httpRequest = async (
    file: File,
    onUploadProgress?: UploadProgressHandler
  ): Promise<string> => {
    // 模式一：前端上传
    if (isClientUpload) {
      // 1.1 生成文件名称
      const fileName = file.name
      // 1.2 获取文件预签名地址
      const presignedInfo = await FileApi.getFilePresignedUrl(fileName, directory)
      // 1.3 上传文件（不能使用 ElUpload 的 ajaxUpload 方法的原因：其使用的是 FormData 上传，Minio 不支持）
      await axios.put(presignedInfo.uploadUrl, file, {
        headers: {
          'Content-Type': file.type || 'application/octet-stream'
        },
        onUploadProgress
      })
      // 1.4. 记录文件信息到后端（默认异步；waitForFileRecord 时等登记完成）
      const record = createFile(presignedInfo, file)
      if (waitForFileRecord) {
        await record
      }
      return presignedInfo.url
    }
    // 模式二：后端上传（业务码非 0 时请求层已经拒绝）
    const res = await FileApi.updateFile({ file, directory }, onUploadProgress)
    return res.data
  }
  // el-upload 的 http-request 适配：传入原始文件，进度转给 on-progress，返回的地址交给 on-success
  const customRequest: UploadRequestHandler = (options) => {
    return httpRequest(options.file, (event: AxiosProgressEvent) => {
      // 部分环境的 Axios 进度事件不带原生 event，这里补一个，避免取不到时报错
      const progressEvent = (event.event ??
        new ProgressEvent('progress', {
          lengthComputable: event.total !== undefined,
          loaded: event.loaded,
          total: event.total ?? 0
        })) as UploadProgressEvent
      progressEvent.percent = event.progress ? event.progress * 100 : 0
      options.onProgress(progressEvent) // 触发 el-upload 的 on-progress
    })
  }

  return {
    uploadUrl,
    httpRequest,
    customRequest
  }
}

/**
 * 创建文件信息
 * @param vo 文件预签名信息
 * @param file 文件
 */
function createFile(vo: FileApi.FilePresignedUrlRespVO, file: File) {
  const fileVo = {
    configId: vo.configId,
    url: vo.url,
    path: vo.path,
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size
  }
  return FileApi.createFile(fileVo)
}

/**
 * 上传类型
 */
enum UPLOAD_TYPE {
  // 客户端直接上传（只支持S3服务）
  CLIENT = 'client',
  // 客户端发送到后端上传
  SERVER = 'server'
}
