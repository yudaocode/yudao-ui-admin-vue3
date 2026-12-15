/** 回复类型枚举 */
export enum ReplyType {
  News = 'news',
  Image = 'image',
  Voice = 'voice',
  Video = 'video',
  Music = 'music',
  Text = 'text'
}

/** 图文类型枚举 */
export enum NewsType {
  Published = '1',
  Draft = '2'
}

/** 回复素材类型枚举 */
export enum ReplyMaterialType {
  Image = 'image',
  Voice = 'voice',
  Video = 'video',
  News = 'news'
}

/** 微信消息类型枚举 */
export enum MpMsgType {
  Event = 'event',
  Text = 'text',
  Voice = 'voice',
  Image = 'image',
  Video = 'video',
  ShortVideo = 'shortvideo',
  Link = 'link',
  Location = 'location',
  Music = 'music',
  News = 'news'
}

/**
 * 自动回复消息类型枚举（Follow: 关注时回复；Message: 消息回复；Keyword: 关键词回复）
 * 作为 tab.name，enum 的数字不能随意修改，与 api 参数相关
 */
export enum AutoReplyMsgType {
  Follow = 1,
  Message = 2,
  Keyword = 3
}
