import * as FileApi from '@/api/infra/file'
import {
  UploadRawFile,
  UploadRequestOptions,
  UploadProgressEvent
} from 'element-plus/es/components/upload/src/upload'
import axios, { AxiosProgressEvent } from 'axios'

/**
 * 获得上传 URL
 */
export const getUploadUrl = (): string => {
  return import.meta.env.VITE_BASE_URL + import.meta.env.VITE_API_URL + '/infra/file/upload'
}

/** 上传成功的结果：两种上传模式都返回文件访问地址 */
export interface UploadResult {
  url: string // 文件访问地址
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
  // 重写ElUpload上传方法
  const httpRequest = async (options: UploadRequestOptions): Promise<UploadResult> => {
    // 文件上传进度监听
    const uploadProgressHandler = (evt: AxiosProgressEvent) => {
      const upEvt: UploadProgressEvent = Object.assign(evt.event)
      upEvt.percent = evt.progress ? evt.progress * 100 : 0
      options.onProgress?.(upEvt) // 触发 el-upload 的 on-progress
    }

    // 模式一：前端上传
    if (isClientUpload) {
      // 1.1 生成文件名称
      const fileName = options.file.name || options.filename
      // 1.2 获取文件预签名地址
      const presignedInfo = await FileApi.getFilePresignedUrl(fileName, directory)
      // 1.3 上传文件（不能使用 ElUpload 的 ajaxUpload 方法的原因：其使用的是 FormData 上传，Minio 不支持）
      await axios.put(presignedInfo.uploadUrl, options.file, {
        headers: {
          'Content-Type': options.file.type || 'application/octet-stream'
        },
        onUploadProgress: uploadProgressHandler
      })
      // 1.4. 记录文件信息到后端（默认异步；waitForFileRecord 时等登记完成）
      const record = createFile(presignedInfo, options.file, fileName)
      if (waitForFileRecord) {
        await record
      }
      return { url: presignedInfo.url }
    }
    // 模式二：后端上传（业务码非 0 时请求层已经拒绝）
    const res = await FileApi.updateFile({ file: options.file, directory }, uploadProgressHandler)
    return { url: res.data }
  }

  return {
    uploadUrl,
    httpRequest
  }
}

/**
 * 创建文件信息
 * @param vo 文件预签名信息
 * @param file 文件
 * @param fileName
 */
function createFile(vo: FileApi.FilePresignedUrlRespVO, file: UploadRawFile, fileName: string) {
  const fileVo = {
    configId: vo.configId,
    url: vo.url,
    path: vo.path,
    name: fileName,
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
