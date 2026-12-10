import request from '@/config/axios'

/** 管理后台 - IM 私聊消息分页 Request VO */
export interface ImPrivateMessageManagerPageReqVO extends PageParam {
  senderId?: number // 发送人编号
  receiverId?: number // 接收人编号
  type?: number // 消息类型，参见 ImContentTypeEnum 枚举
  content?: string // 消息内容
  status?: number // 消息状态，参见 ImMessageStatusEnum 枚举
  sendTime?: string[] // 发送时间
}

/** 管理后台 - IM 私聊消息 Response VO */
export interface ImPrivateMessageManagerRespVO {
  id: number // 消息编号
  clientMessageId?: string // 客户端消息编号
  senderId: number // 发送人编号
  senderNickname?: string // 发送人昵称
  receiverId: number // 接收人编号
  receiverNickname?: string // 接收人昵称
  type: number // 消息类型，参见 ImContentTypeEnum 枚举
  content: string // 消息内容（JSON 格式）
  status: number // 消息状态，参见 ImMessageStatusEnum 枚举
  receiptStatus: number // 回执状态，参见 ImMessageReceiptStatusEnum 枚举
  sendTime: Date // 发送时间
  createTime: Date // 创建时间
}

/** 查询私聊消息分页 */
export const getManagerPrivateMessagePage = async (params: ImPrivateMessageManagerPageReqVO) => {
  return await request.get<PageResult<ImPrivateMessageManagerRespVO[]>>({
    url: '/im/manager/message/private/page',
    params
  })
}

/** 查询私聊消息 */
export const getManagerPrivateMessage = async (id: number) => {
  return await request.get<ImPrivateMessageManagerRespVO>({
    url: '/im/manager/message/private/get',
    params: { id }
  })
}
