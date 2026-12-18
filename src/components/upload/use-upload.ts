import type { AxiosProgressEvent, AxiosRequestConfig } from 'axios'
import type { UploadProgressEvent, UploadRequestHandler } from 'element-plus'

import type { FilePresignedUrlRespVO } from '@/api/infra/file'

import axios from 'axios'
import { ElMessage } from 'element-plus'

import { createFile as createFileApi, getFilePresignedUrl, updateFile } from '@/api/infra/file'

/** 上传进度回调，与 Axios 的 onUploadProgress 一致 */
export type UploadProgressHandler = AxiosRequestConfig['onUploadProgress']

/**
 * 生成 el-upload 的 http-request：用传入的上传方法发送原始文件，Axios 上传进度转给 on-progress，
 * 成功结果交给 on-success，失败交给 on-error
 *
 * @param upload 上传方法，业务传入已有的 API 方法
 */
export const createUploadRequest = (
  upload: (file: File, onUploadProgress: UploadProgressHandler) => Promise<unknown>
): UploadRequestHandler => {
  return (options) =>
    upload(options.file, (event: AxiosProgressEvent) => {
      // 部分环境的 Axios 进度事件不带原生 event，这里补一个，避免取不到时报错
      const nativeEvent: ProgressEvent =
        event.event ??
        new ProgressEvent('progress', {
          lengthComputable: event.total !== undefined,
          loaded: event.loaded,
          total: event.total ?? 0
        })
      const progressEvent: UploadProgressEvent = Object.assign(nativeEvent, {
        percent: event.progress ? event.progress * 100 : 0
      })
      options.onProgress(progressEvent) // 触发 el-upload 的 on-progress
    })
}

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
      const presignedInfo = await getFilePresignedUrl(fileName, directory)
      // 1.3 上传文件（不能使用 ElUpload 的 ajaxUpload 方法的原因：其使用的是 FormData 上传，Minio 不支持）
      // 直传不经过请求层，失败时在这里提示
      await axios
        .put(presignedInfo.uploadUrl, file, {
          headers: {
            'Content-Type': file.type || 'application/octet-stream'
          },
          onUploadProgress
        })
        .catch((error) => {
          ElMessage.error('上传失败，请您重新上传！')
          throw error
        })
      // 1.4. 记录文件信息到后端（默认异步；waitForFileRecord 时等登记完成）
      const record = createFile(presignedInfo, file)
      if (waitForFileRecord) {
        await record
      }
      return presignedInfo.url
    }
    // 模式二：后端上传（业务码非 0 时请求层已经拒绝）
    const res = await updateFile({ file, directory }, onUploadProgress)
    return res.data
  }
  // el-upload 的 http-request 适配：传入原始文件，进度转给 on-progress，返回的地址交给 on-success
  const customRequest = createUploadRequest(httpRequest)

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
function createFile(vo: FilePresignedUrlRespVO, file: File) {
  const fileVo = {
    configId: vo.configId,
    url: vo.url,
    path: vo.path,
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size
  }
  return createFileApi(fileVo)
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
