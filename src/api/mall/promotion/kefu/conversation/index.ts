import request from '@/config/axios'

/** 客服会话 Response VO */
export interface KeFuConversationRespVO {
  id: number // 编号
  userId: number // 会话所属用户
  userAvatar: string // 会话所属用户头像
  userNickname: string // 会话所属用户昵称
  lastMessageTime: Date // 最后聊天时间
  lastMessageContent: string // 最后聊天内容
  lastMessageContentType: number // 最后发送的消息类型
  adminPinned: boolean // 管理端置顶
  userDeleted: boolean // 用户是否可见
  adminDeleted: boolean // 管理员是否可见
  adminUnreadMessageCount: number // 管理员未读消息数
  createTime: Date // 创建时间
}

/** 客服会话置顶 Request VO */
export interface KeFuConversationUpdatePinnedReqVO {
  id: number // 编号
  adminPinned: boolean // 管理端置顶
}

/** 查询客服会话列表 */
export const getConversationList = async () => {
  return await request.get<KeFuConversationRespVO[]>({ url: '/promotion/kefu-conversation/list' })
}

/** 查询客服会话 */
export const getConversation = async (id: number) => {
  return await request.get<KeFuConversationRespVO | null>({
    url: '/promotion/kefu-conversation/get?id=' + id
  })
}

/** 置顶/取消置顶客服会话 */
export const updateConversationPinned = async (data: KeFuConversationUpdatePinnedReqVO) => {
  return await request.put<boolean>({
    url: '/promotion/kefu-conversation/update-conversation-pinned',
    data
  })
}

/** 删除客服会话 */
export const deleteConversation = async (id: number) => {
  return await request.delete<boolean>({ url: '/promotion/kefu-conversation/delete?id=' + id })
}
