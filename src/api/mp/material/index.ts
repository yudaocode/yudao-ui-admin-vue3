import type { AxiosRequestConfig } from 'axios'

import request from '@/config/axios'

/** 公众号素材的分页 Request VO */
export interface MpMaterialPageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
  permanent?: boolean // 是否永久
  type?: string // 文件类型，参见 WxConsts.MediaFileType 枚举
}

/** 公众号素材 Response VO */
export interface MpMaterialRespVO {
  id: number // 主键
  accountId: number // 公众号账号的编号
  appId: string // 公众号账号的 appId
  mediaId: string // 素材的 media_id
  type: string // 文件类型，参见 WxConsts.MediaFileType 枚举
  permanent: boolean // 是否永久，true - 永久；false - 临时
  url: string // 素材的 URL
  name?: string // 名字
  mpUrl?: string // 公众号文件 URL，只有【永久素材】使用
  title?: string // 视频素材的标题，只有【永久素材】使用
  introduction?: string // 视频素材的描述，只有【永久素材】使用
  createTime: Date // 创建时间
}

/** 公众号素材上传临时 Request VO（file 为 multipart 文件，另行传递） */
export interface MpMaterialUploadTemporaryReqVO {
  accountId: number // 公众号账号的编号
  type: string // 文件类型，参见 WxConsts.MediaFileType 枚举
}

/** 公众号素材上传永久 Request VO（file 为 multipart 文件，另行传递） */
export interface MpMaterialUploadPermanentReqVO {
  accountId: number // 公众号账号的编号
  type: string // 文件类型，参见 WxConsts.MediaFileType 枚举
  name?: string // 名字，如果 name 为空，则使用 file 文件名
  title?: string // 视频素材的标题，文件类型为 video 时，必填
  introduction?: string // 视频素材的描述，文件类型为 video 时，必填
}

/** 公众号素材上传图文内容中的图片 Request VO（file 为 multipart 文件，另行传递） */
export interface MpMaterialUploadNewsImageReqVO {
  accountId: number // 公众号账号的编号
}

/** 公众号素材上传结果 Response VO */
export interface MpMaterialUploadRespVO {
  mediaId: string // 素材的 media_id
  url: string // 素材的 URL
}

/** 查询素材分页 */
export const getMaterialPage = (query: MpMaterialPageReqVO) => {
  return request.get<PageResult<MpMaterialRespVO>>({
    url: '/mp/material/page',
    params: query
  })
}

/** 删除素材 */
export const deletePermanentMaterial = (id: number) => {
  return request.delete<boolean>({
    url: '/mp/material/delete-permanent?id=' + id
  })
}

/** 上传临时素材 */
export const uploadTemporaryMaterial = (
  data: MpMaterialUploadTemporaryReqVO & { file: File },
  onUploadProgress?: AxiosRequestConfig['onUploadProgress']
) => {
  return request.upload<IResponse<MpMaterialUploadRespVO>>({
    url: '/mp/material/upload-temporary',
    data,
    onUploadProgress
  })
}

/** 上传永久素材 */
export const uploadPermanentMaterial = (
  data: MpMaterialUploadPermanentReqVO & { file: File },
  onUploadProgress?: AxiosRequestConfig['onUploadProgress']
) => {
  return request.upload<IResponse<MpMaterialUploadRespVO>>({
    url: '/mp/material/upload-permanent',
    data,
    onUploadProgress
  })
}

/** 上传图文内容中的图片 */
export const uploadNewsImage = (data: MpMaterialUploadNewsImageReqVO & { file: File }) => {
  return request.upload<IResponse<string>>({
    url: '/mp/material/upload-news-image',
    data
  })
}
