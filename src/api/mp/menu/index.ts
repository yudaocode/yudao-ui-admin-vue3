import request from '@/config/axios'
import type { MpMessageArticle } from '@/api/mp/message'

/** 管理后台 - 公众号菜单保存 Request VO */
export interface MpMenuSaveReqVO {
  accountId: number // 公众号账号的编号
  menus: MpMenuSaveReqMenu[] // 菜单数组
}

/** 管理后台 - 公众号菜单保存时的每个菜单 */
export interface MpMenuSaveReqMenu {
  name?: string // 菜单名称
  menuKey?: string // 菜单标识，对应公众号按钮的 key
  parentId?: number // 父菜单编号
  type?: string // 按钮类型，参见 WxConsts.MenuButtonType 枚举
  url?: string // 网页链接
  miniProgramAppId?: string // 小程序的 appId
  miniProgramPagePath?: string // 小程序的页面路径
  articleId?: string // 跳转图文的媒体编号
  replyMessageType?: string // 回复的消息类型 枚举 TEXT、IMAGE、VOICE、VIDEO、NEWS、MUSIC
  replyContent?: string // 回复的消息内容
  replyMediaId?: string // 回复的媒体 id
  replyMediaUrl?: string // 回复的媒体 URL
  replyThumbMediaId?: string // 缩略图的媒体 id
  replyThumbMediaUrl?: string // 缩略图的媒体 URL
  replyTitle?: string // 回复的标题
  replyDescription?: string // 回复的描述
  replyArticles?: MpMessageArticle[] // 回复的图文消息数组，消息类型为 NEWS 时使用
  replyMusicUrl?: string // 回复的音乐链接
  replyHqMusicUrl?: string // 高质量音乐链接
  children?: MpMenuSaveReqMenu[] // 子菜单数组
}

/** 管理后台 - 公众号菜单 Response VO */
export interface MpMenuRespVO {
  name?: string // 菜单名称
  menuKey?: string // 菜单标识，对应公众号按钮的 key
  parentId?: number // 父菜单编号
  type?: string // 按钮类型，参见 WxConsts.MenuButtonType 枚举
  url?: string // 网页链接
  miniProgramAppId?: string // 小程序的 appId
  miniProgramPagePath?: string // 小程序的页面路径
  articleId?: string // 跳转图文的媒体编号
  replyMessageType?: string // 回复的消息类型 枚举 TEXT、IMAGE、VOICE、VIDEO、NEWS、MUSIC
  replyContent?: string // 回复的消息内容
  replyMediaId?: string // 回复的媒体 id
  replyMediaUrl?: string // 回复的媒体 URL
  replyThumbMediaId?: string // 缩略图的媒体 id
  replyThumbMediaUrl?: string // 缩略图的媒体 URL
  replyTitle?: string // 回复的标题
  replyDescription?: string // 回复的描述
  replyArticles?: MpMessageArticle[] // 回复的图文消息数组，消息类型为 NEWS 时使用
  replyMusicUrl?: string // 回复的音乐链接
  replyHqMusicUrl?: string // 高质量音乐链接
  id: number // 主键
  accountId: number // 公众号账号的编号
  appId: string // 公众号 appId
  createTime: Date // 创建时间
}

/** 获得公众号菜单列表 */
export const getMenuList = (accountId: number) => {
  return request.get<MpMenuRespVO[]>({
    url: '/mp/menu/list?accountId=' + accountId
  })
}

/** 保存公众号菜单 */
export const saveMenu = (accountId: number, menus: MpMenuSaveReqMenu[]) => {
  return request.post<boolean>({
    url: '/mp/menu/save',
    data: {
      accountId,
      menus
    }
  })
}

/** 删除公众号菜单 */
export const deleteMenu = (accountId: number) => {
  return request.delete<boolean>({
    url: '/mp/menu/delete?accountId=' + accountId
  })
}
