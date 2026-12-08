import request from '@/config/axios'

/** 管理后台 - IM 频道消息分页 Request VO */
export interface ImChannelMessagePageReqVO extends PageParam {
  channelId?: number // 频道编号
  materialId?: number // 素材编号
  sendTime?: string[] // 发送时间
}

/** 管理后台 - IM 频道消息推送 Request VO */
export interface ImChannelMessageSendReqVO {
  materialId: number // 素材编号
  receiverUserIds?: number[] // 接收人编号列表；为空表示全员
}

/** 管理后台 - IM 频道消息 Response VO */
export interface ImChannelMessageRespVO {
  id: number // 编号
  channelId: number // 频道编号
  channelName?: string // 频道名称（关联查询填充）
  materialId: number // 素材编号
  materialTitle?: string // 素材标题（关联查询填充）
  materialCoverUrl?: string // 素材封面 URL（关联查询填充）
  type: number // 消息类型，参见 ImContentTypeEnum 枚举类
  content?: string // 消息内容；payload JSON 快照
  receiverUserIds?: number[] // 接收人编号列表；为空表示全员
  sendTime: Date // 发送时间
}

/** 立即推送频道消息 */
export const sendManagerChannelMessage = async (data: ImChannelMessageSendReqVO) => {
  return await request.post<number>({ url: '/im/manager/channel-message/send', data })
}

/** 删除频道消息 */
export const deleteManagerChannelMessage = async (id: number) => {
  return await request.delete<boolean>({
    url: '/im/manager/channel-message/delete',
    params: { id }
  })
}

/** 获得频道消息分页 */
export const getManagerChannelMessagePage = async (params: ImChannelMessagePageReqVO) => {
  return await request.get<PageResult<ImChannelMessageRespVO[]>>({
    url: '/im/manager/channel-message/page',
    params
  })
}
