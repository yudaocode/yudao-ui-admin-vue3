import request from '@/config/axios'

/** 管理后台 - IM 群聊消息分页 Request VO */
export interface ImGroupMessageManagerPageReqVO extends PageParam {
  groupId?: number // 群编号
  senderId?: number // 发送人编号
  type?: number // 消息类型，参见 ImContentTypeEnum 枚举类
  content?: string // 消息内容
  status?: number // 消息状态，参见 ImMessageStatusEnum 枚举类
  sendTime?: string[] // 发送时间
}

/** 管理后台 - IM 群聊消息 Response VO */
export interface ImGroupMessageManagerRespVO {
  id: number // 消息编号
  clientMessageId?: string // 客户端消息编号
  groupId: number // 群编号
  groupName?: string // 群名称
  senderId: number // 发送人编号
  senderNickname?: string // 发送人昵称
  type: number // 消息类型，参见 ImContentTypeEnum 枚举类
  content: string // 消息内容（JSON 格式）
  status: number // 消息状态，参见 ImMessageStatusEnum 枚举类
  atUserIds?: number[] // @ 目标用户编号列表（-1 表示 @所有人）
  atUserNicknames?: (string | null)[] // @ 目标用户昵称列表（-1 位置为 null，前端根据 atUserIds 自行展示「@所有人」）
  receiptStatus?: number // 回执状态，参见 ImMessageReceiptStatusEnum 枚举类
  sendTime: Date // 发送时间
  createTime: Date // 创建时间
}

/** 获得群聊消息分页 */
export const getManagerGroupMessagePage = async (params: ImGroupMessageManagerPageReqVO) => {
  return await request.get<PageResult<ImGroupMessageManagerRespVO[]>>({
    url: '/im/manager/message/group/page',
    params
  })
}

/** 获得群聊消息详情 */
export const getManagerGroupMessage = async (id: number) => {
  return await request.get<ImGroupMessageManagerRespVO>({
    url: '/im/manager/message/group/get',
    params: { id }
  })
}
