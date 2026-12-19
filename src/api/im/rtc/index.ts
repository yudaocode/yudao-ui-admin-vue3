import request from '@/config/axios'

/** 创建通话 Request VO */
export interface ImRtcCallCreateReqVO {
  conversationType: number // 会话类型，参见 ImConversationTypeEnum 枚举
  mediaType: number // 媒体类型，参见 ImRtcCallMediaTypeEnum 枚举
  groupId?: number // 群编号；群聊场景必填
  inviteeIds: number[] // 被邀请的用户编号集合；私聊必传 1 个对端，群聊必传至少 1 人
}

/** 通话中追加邀请 Request VO；仅群通话可用 */
export interface ImRtcCallInviteReqVO {
  room: string // 业务通话编号
  inviteeIds: number[] // 新邀请的用户编号集合
}

/** 通话会话 Response VO；发起、加入、接听通话共用 */
export interface ImRtcCallRespVO {
  room: string // 业务通话编号
  livekitUrl: string // LiveKit Server WebSocket 地址；前端 connect 用
  token?: string // LiveKit 接入 Token；通话已结束时为空
  conversationType: number // 会话类型，参见 ImConversationTypeEnum 枚举
  mediaType: number // 媒体类型，参见 ImRtcCallMediaTypeEnum 枚举
  status: number // 状态，参见 ImRtcCallStatusEnum 枚举
  endReason?: number // 结束原因，参见 ImRtcCallEndReasonEnum 枚举；仅 status=ENDED 时有值
  inviterId: number // 发起人编号
  groupId?: number // 群编号；群通话才有
  inviteeIds?: number[] // 响铃中的被邀请人编号集合
  joinedUserIds?: number[] // 已加入房间的成员编号集合
}

/** 群活跃通话 Response VO；不含 token */
export interface ImRtcGroupCallRespVO {
  room: string // 业务通话编号
  groupId: number // 群编号
  mediaType: number // 媒体类型，参见 ImRtcCallMediaTypeEnum 枚举
  inviterId: number // 发起人编号
  joinedUserIds?: number[] // 已加入房间的用户编号集合
  inviteeIds?: number[] // 响铃中的被邀请人编号集合
}

/** 发起通话 */
export const createCall = (data: ImRtcCallCreateReqVO) => {
  return request.post<ImRtcCallRespVO>({ url: '/im/rtc/create', data })
}

/** 追加邀请通话成员（仅群通话） */
export const inviteCall = (data: ImRtcCallInviteReqVO) => {
  return request.post<boolean>({ url: '/im/rtc/invite', data })
}

/** 加入群通话 */
export const joinCall = (room: string) => {
  return request.post<ImRtcCallRespVO>({ url: '/im/rtc/join', params: { room } })
}

/** 接听通话 */
export const acceptCall = (room: string) => {
  return request.post<ImRtcCallRespVO>({ url: '/im/rtc/accept', params: { room } })
}

/** 拒绝通话 */
export const rejectCall = (room: string) => {
  return request.post<boolean>({ url: '/im/rtc/reject', params: { room } })
}

/** 取消通话（仅主叫，接通前） */
export const cancelCall = (room: string) => {
  return request.post<boolean>({ url: '/im/rtc/cancel', params: { room } })
}

/** 离开通话 */
export const leaveCall = (room: string) => {
  return request.post<boolean>({ url: '/im/rtc/leave', params: { room } })
}

/** 检查通话振铃超时 */
export const noAnswerCallCheck = (room: string) => {
  return request.post<boolean>({ url: '/im/rtc/no-answer-call-check', params: { room } })
}

/** 查询群进行中的通话 */
export const getActiveCall = (groupId: number) => {
  return request.get<ImRtcGroupCallRespVO | null>({
    url: '/im/rtc/get-active-call',
    params: { groupId }
  })
}
