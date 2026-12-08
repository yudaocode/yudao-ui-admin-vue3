import request from '@/config/axios'

/** 发送客服消息 Request VO */
export interface KeFuMessageSendReqVO {
  conversationId: number // 会话编号
  contentType: number // 消息类型
  content: string // 消息
  senderId?: number // 发送人编号
  senderType?: number // 发送人类型
}

/** 客服消息列表 Request VO */
export interface KeFuMessageListReqVO {
  conversationId: number // 会话编号
  createTime?: Date // 发送时间
  limit?: number // 每次查询条数，最大值为 100；不传时后端默认 10
}

/** 客服消息 Response VO */
export interface KeFuMessageRespVO {
  id: number // 编号
  conversationId: number // 会话编号
  senderId: number // 发送人编号
  senderAvatar: string // 发送人头像
  senderType: number // 发送人类型
  receiverId: number // 接收人编号
  receiverType: number // 接收人类型
  contentType: number // 消息类型
  content: string // 消息
  readStatus: boolean // 是否已读
  createTime: Date // 创建时间
}

/** 发送客服消息 */
export const sendKeFuMessage = async (data: KeFuMessageSendReqVO) => {
  return await request.post<number>({ url: '/promotion/kefu-message/send', data })
}

/** 更新客服消息已读状态 */
export const updateKeFuMessageReadStatus = async (conversationId: number) => {
  return await request.put<boolean>({
    url: '/promotion/kefu-message/update-read-status?conversationId=' + conversationId
  })
}

/** 获得客服消息列表 */
export const getKeFuMessageList = async (params: KeFuMessageListReqVO) => {
  return await request.get<KeFuMessageRespVO[]>({ url: '/promotion/kefu-message/list', params })
}
