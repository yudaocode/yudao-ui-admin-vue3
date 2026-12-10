import request from '@/config/axios'
import type { MpMessageArticle } from '@/api/mp/message'

/** 公众号自动回复的分页 Request VO */
export interface MpAutoReplyPageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
  type?: number // 回复类型，参见 MpAutoReplyTypeEnum 枚举
}

/** 公众号自动回复的创建 Request VO */
export interface MpAutoReplyCreateReqVO {
  type: number // 回复类型，参见 MpAutoReplyTypeEnum 枚举
  requestKeyword?: string // 请求的关键字，当 type 为 MpAutoReplyTypeEnum#KEYWORD 时，必填
  requestMatch?: number // 请求的匹配方式，参见 MpAutoReplyMatchEnum 枚举；当 type 为 MpAutoReplyTypeEnum#KEYWORD 时，必填
  requestMessageType?: string // 请求的消息类型，当 type 为 MpAutoReplyTypeEnum#MESSAGE 时，必填
  responseMessageType: string // 回复的消息类型，参见 WxConsts.XmlMsgType 枚举
  responseContent?: string // 回复的消息内容
  responseMediaId?: string // 回复的媒体 id
  responseMediaUrl?: string // 回复的媒体 URL
  responseThumbMediaId?: string // 缩略图的媒体 id
  responseThumbMediaUrl?: string // 缩略图的媒体 URL
  responseTitle?: string // 回复的标题
  responseDescription?: string // 回复的描述
  responseArticles?: MpMessageArticle[] // 回复的图文消息，消息类型为 NEWS 时使用
  responseMusicUrl?: string // 回复的音乐链接
  responseHqMusicUrl?: string // 高质量音乐链接
  accountId: number // 公众号账号的编号
}

/** 公众号自动回复的更新 Request VO */
export interface MpAutoReplyUpdateReqVO {
  type: number // 回复类型，参见 MpAutoReplyTypeEnum 枚举
  requestKeyword?: string // 请求的关键字，当 type 为 MpAutoReplyTypeEnum#KEYWORD 时，必填
  requestMatch?: number // 请求的匹配方式，参见 MpAutoReplyMatchEnum 枚举；当 type 为 MpAutoReplyTypeEnum#KEYWORD 时，必填
  requestMessageType?: string // 请求的消息类型，当 type 为 MpAutoReplyTypeEnum#MESSAGE 时，必填
  responseMessageType: string // 回复的消息类型，参见 WxConsts.XmlMsgType 枚举
  responseContent?: string // 回复的消息内容
  responseMediaId?: string // 回复的媒体 id
  responseMediaUrl?: string // 回复的媒体 URL
  responseThumbMediaId?: string // 缩略图的媒体 id
  responseThumbMediaUrl?: string // 缩略图的媒体 URL
  responseTitle?: string // 回复的标题
  responseDescription?: string // 回复的描述
  responseArticles?: MpMessageArticle[] // 回复的图文消息，消息类型为 NEWS 时使用
  responseMusicUrl?: string // 回复的音乐链接
  responseHqMusicUrl?: string // 高质量音乐链接
  id: number // 主键
}

/** 公众号自动回复 Response VO */
export interface MpAutoReplyRespVO {
  type: number // 回复类型，参见 MpAutoReplyTypeEnum 枚举
  requestKeyword?: string // 请求的关键字，当 type 为 MpAutoReplyTypeEnum#KEYWORD 时，必填
  requestMatch?: number // 请求的匹配方式，参见 MpAutoReplyMatchEnum 枚举；当 type 为 MpAutoReplyTypeEnum#KEYWORD 时，必填
  requestMessageType?: string // 请求的消息类型，当 type 为 MpAutoReplyTypeEnum#MESSAGE 时，必填
  responseMessageType: string // 回复的消息类型，参见 WxConsts.XmlMsgType 枚举
  responseContent?: string // 回复的消息内容
  responseMediaId?: string // 回复的媒体 id
  responseMediaUrl?: string // 回复的媒体 URL
  responseThumbMediaId?: string // 缩略图的媒体 id
  responseThumbMediaUrl?: string // 缩略图的媒体 URL
  responseTitle?: string // 回复的标题
  responseDescription?: string // 回复的描述
  responseArticles?: MpMessageArticle[] // 回复的图文消息，消息类型为 NEWS 时使用
  responseMusicUrl?: string // 回复的音乐链接
  responseHqMusicUrl?: string // 高质量音乐链接
  id: number // 主键
  accountId: number // 公众号账号的编号
  appId: string // 公众号 appId
  createTime: Date // 创建时间
}

/** 新增公众号自动回复 */
export const createAutoReply = (data: MpAutoReplyCreateReqVO) => {
  return request.post<number>({
    url: '/mp/auto-reply/create',
    data: data
  })
}

/** 更新公众号自动回复 */
export const updateAutoReply = (data: MpAutoReplyUpdateReqVO) => {
  return request.put<boolean>({
    url: '/mp/auto-reply/update',
    data: data
  })
}

/** 删除公众号自动回复 */
export const deleteAutoReply = (id: number) => {
  return request.delete<boolean>({
    url: '/mp/auto-reply/delete?id=' + id
  })
}

/** 查询公众号自动回复 */
export const getAutoReply = (id: number) => {
  return request.get<MpAutoReplyRespVO>({
    url: '/mp/auto-reply/get?id=' + id
  })
}

/** 查询公众号自动回复分页 */
export const getAutoReplyPage = (query: MpAutoReplyPageReqVO) => {
  return request.get<PageResult<MpAutoReplyRespVO[]>>({
    url: '/mp/auto-reply/page',
    params: query
  })
}
