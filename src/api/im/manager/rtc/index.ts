import request from '@/config/axios'

/** 管理后台 - IM 通话记录分页 Request VO */
export interface ImRtcCallManagerPageReqVO extends PageParam {
  inviterUserId?: number // 发起人用户编号
  conversationType?: number // 会话类型，参见 ImConversationTypeEnum 枚举类
  mediaType?: number // 媒体类型，参见 ImRtcCallMediaTypeEnum 枚举类
  status?: number // 通话状态，参见 ImRtcCallStatusEnum 枚举类
  endReason?: number // 结束原因，参见 ImRtcCallEndReasonEnum 枚举类
  startTime?: string[] // 发起时间
}

/** 管理后台 - IM 通话记录 Response VO */
export interface ImRtcCallManagerRespVO {
  id: number // 编号
  room: string // 业务通话编号
  conversationType: number // 会话类型，参见 ImConversationTypeEnum 枚举类
  mediaType: number // 媒体类型，参见 ImRtcCallMediaTypeEnum 枚举类
  inviterUserId: number // 发起人用户编号
  inviterNickname?: string // 发起人昵称
  groupId?: number // 群编号；私聊为空
  groupName?: string // 群名称；私聊为空
  status: number // 通话状态，参见 ImRtcCallStatusEnum 枚举类
  endReason?: number // 结束原因，参见 ImRtcCallEndReasonEnum 枚举类
  startTime: Date // 发起时间
  acceptTime?: Date // 接通时间；未接通为空
  endTime?: Date // 结束时间；未结束为空
  createTime: Date // 创建时间
}

/** 管理后台 - IM 通话参与者 Response VO */
export interface ImRtcParticipantManagerRespVO {
  id: number // 编号
  callId: number // 通话编号
  userId: number // 参与者用户编号
  userNickname?: string // 参与者昵称
  role: number // 参与角色，参见 ImRtcParticipantRoleEnum 枚举类
  status: number // 参与状态，参见 ImRtcParticipantStatusEnum 枚举类
  inviteTime: Date // 被邀请时间
  acceptTime?: Date // 接听时间；未接听为空
  leaveTime?: Date // 离开时间；未加入为空
}

/** 获得通话记录分页 */
export const getManagerRtcCallPage = async (params: ImRtcCallManagerPageReqVO) => {
  return await request.get<PageResult<ImRtcCallManagerRespVO[]>>({
    url: '/im/manager/rtc/page',
    params
  })
}

/** 获得通话参与者列表 */
export const getManagerRtcCallParticipantList = async (id: number) => {
  return await request.get<ImRtcParticipantManagerRespVO[]>({
    url: '/im/manager/rtc/participant-list',
    params: { id }
  })
}
