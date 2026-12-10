import request from '@/config/axios'

/** 公众号消息中的图文条目，对应后端 MpMessageDO.Article */
export interface MpMessageArticle {
  title?: string // 图文消息标题
  description?: string // 图文消息描述
  picUrl?: string // 图片链接
  url?: string // 点击图文消息跳转链接
}

/** 公众号消息分页 Request VO */
export interface MpMessagePageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
  type?: string // 消息类型，参见 WxConsts.XmlMsgType 枚举
  openid?: string // 公众号粉丝标识
  userId?: string // 公众号粉丝 UserId
  createTime?: string[] // 创建时间
}

/** 公众号消息发送 Request VO */
export interface MpMessageSendReqVO {
  userId: number // 公众号粉丝的编号
  type: string // 消息类型，参见 WxConsts.KefuMsgType 枚举
  content?: string // 消息内容
  mediaId?: string // 媒体 ID
  title?: string // 标题
  description?: string // 描述
  thumbMediaId?: string // 缩略图的媒体 id
  articles?: MpMessageArticle[] // 图文消息
  musicUrl?: string // 音乐链接，消息类型为 MUSIC 时
  hqMusicUrl?: string // 高质量音乐链接，消息类型为 MUSIC 时
}

/** 公众号消息 Response VO */
export interface MpMessageRespVO {
  id: number // 主键
  msgId: number // 微信公众号消息 id
  accountId: number // 公众号账号的编号
  appId: string // 公众号账号的 appid
  userId: number // 公众号粉丝编号
  openid: string // 公众号粉丝标志
  type: string // 消息类型，参见 WxConsts.XmlMsgType 枚举
  sendFrom: number // 消息来源，参见 MpMessageSendFromEnum 枚举
  content?: string // 消息内容，消息类型为 text 时，才有值
  mediaId?: string // 媒体素材的编号，消息类型为 image、voice、video 时，才有值
  mediaUrl?: string // 媒体文件的 URL，消息类型为 image、voice、video 时，才有值
  recognition?: string // 语音识别后文本，消息类型为 voice 时，才有值
  format?: string // 语音格式，消息类型为 voice 时，才有值
  title?: string // 标题，消息类型为 video、music、link 时，才有值
  description?: string // 描述，消息类型为 video、music 时，才有值
  thumbMediaId?: string // 缩略图的媒体 id，消息类型为 video、music 时，才有值
  thumbMediaUrl?: string // 缩略图的媒体 URL，消息类型为 video、music 时，才有值
  url?: string // 点击图文消息跳转链接，消息类型为 link 时，才有值
  locationX?: number // 地理位置维度，消息类型为 location 时，才有值
  locationY?: number // 地理位置经度，消息类型为 location 时，才有值
  scale?: number // 地图缩放大小，消息类型为 location 时，才有值
  label?: string // 详细地址，消息类型为 location 时，才有值
  articles?: MpMessageArticle[] // 图文消息数组，消息类型为 news 时，才有值
  musicUrl?: string // 音乐链接，消息类型为 music 时，才有值
  hqMusicUrl?: string // 高质量音乐链接，消息类型为 music 时，才有值
  event?: string // 事件类型，参见 WxConsts.EventType 枚举
  eventKey?: string // 事件 Key，参见 WxConsts.EventType 枚举
  createTime: Date // 创建时间
}

/** 查询公众号消息分页 */
export const getMessagePage = (query: MpMessagePageReqVO) => {
  return request.get<PageResult<MpMessageRespVO[]>>({
    url: '/mp/message/page',
    params: query
  })
}

/** 给粉丝发送消息 */
export const sendMessage = (data: MpMessageSendReqVO) => {
  return request.post<MpMessageRespVO>({
    url: '/mp/message/send',
    data: data
  })
}
