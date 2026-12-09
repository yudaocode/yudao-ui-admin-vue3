import request from '@/config/axios'
import qs from 'qs'

/** 站内信分页 Request VO */
export interface NotifyMessagePageReqVO extends PageParam {
  userId?: number // 用户编号
  userType?: number // 用户类型，参见 UserTypeEnum 枚举
  templateCode?: string // 模板编码
  templateType?: number // 模版类型，对应 system_notify_template_type 字典
  createTime?: string[] // 创建时间
}

/** 我的站内信分页 Request VO */
export interface NotifyMessageMyPageReqVO extends PageParam {
  readStatus?: boolean // 是否已读
  createTime?: string[] // 创建时间
}

/** 站内信 Response VO */
export interface NotifyMessageRespVO {
  id: number // ID
  userId: number // 用户编号
  userType: number // 用户类型，参见 UserTypeEnum 枚举
  templateId: number // 模版编号
  templateCode: string // 模板编码
  templateNickname: string // 模版发送人名称
  templateContent: string // 模版内容
  templateType: number // 模版类型，对应 system_notify_template_type 字典
  templateParams: Record<string, any> // 模版参数
  readStatus: boolean // 是否已读
  readTime?: Date // 阅读时间
  createTime: Date // 创建时间
}

/** 查询站内信分页 */
export const getNotifyMessagePage = async (params: NotifyMessagePageReqVO) => {
  return await request.get<PageResult<NotifyMessageRespVO[]>>({
    url: '/system/notify-message/page',
    params
  })
}

/** 查询我的站内信分页 */
export const getMyNotifyMessagePage = async (params: NotifyMessageMyPageReqVO) => {
  return await request.get<PageResult<NotifyMessageRespVO[]>>({
    url: '/system/notify-message/my-page',
    params
  })
}

/** 标记站内信为已读 */
export const updateNotifyMessageRead = async (ids: number[]) => {
  return await request.put<boolean>({
    url: '/system/notify-message/update-read?' + qs.stringify({ ids: ids }, { indices: false })
  })
}

/** 标记所有站内信为已读 */
export const updateAllNotifyMessageRead = async () => {
  return await request.put<boolean>({ url: '/system/notify-message/update-all-read' })
}

/** 查询当前用户的最新未读站内信列表 */
export const getUnreadNotifyMessageList = async () => {
  return await request.get<NotifyMessageRespVO[]>({
    url: '/system/notify-message/get-unread-list'
  })
}

/** 查询当前用户的未读站内信数量 */
export const getUnreadNotifyMessageCount = async () => {
  return await request.get<number>({ url: '/system/notify-message/get-unread-count' })
}
