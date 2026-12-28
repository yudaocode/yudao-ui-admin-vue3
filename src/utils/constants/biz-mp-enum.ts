/** 回复类型枚举 */
export enum ReplyType {
  News = 'news', // 图文消息
  Image = 'image', // 图片消息
  Voice = 'voice', // 语音消息
  Video = 'video', // 视频消息
  Music = 'music', // 音乐消息
  Text = 'text' // 文本消息
}

/** 图文类型枚举 */
export enum NewsType {
  Published = '1', // 已发布图文
  Draft = '2' // 草稿箱图文
}

/** 回复素材类型枚举 */
export enum ReplyMaterialType {
  Image = 'image', // 图片
  Voice = 'voice', // 语音
  Video = 'video', // 视频
  News = 'news' // 图文
}

/** 微信消息类型枚举 */
export enum MpMsgType {
  Event = 'event', // 事件推送
  Text = 'text', // 文本消息
  Voice = 'voice', // 语音消息
  Image = 'image', // 图片消息
  Video = 'video', // 视频消息
  ShortVideo = 'shortvideo', // 短视频消息
  Link = 'link', // 链接消息
  Location = 'location', // 地理位置消息
  Music = 'music', // 音乐消息
  News = 'news' // 图文消息
}

/**
 * 自动回复消息类型枚举
 * 作为 tab.name，enum 的数字不能随意修改，与 api 参数相关
 */
export enum AutoReplyMsgType {
  Follow = 1, // 关注时回复
  Message = 2, // 消息回复
  Keyword = 3 // 关键词回复
}
