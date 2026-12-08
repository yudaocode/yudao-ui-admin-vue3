import request from '@/config/axios'

/** 创建通话 Request VO */
export interface ImRtcCallCreateReqVO {
  conversationType: number // 会话类型
  mediaType: number // 媒体类型
  groupId?: number // 群编号；群聊场景必填
  inviteeIds: number[] // 被邀请的用户编号集合；私聊必传 1 个对端，群聊必传至少 1 人
}

/** 通话中追加邀请 Request VO；仅群通话可用 */
export interface ImRtcCallInviteReqVO {
  room: string // 业务通话编号
  inviteeIds: number[] // 新邀请的用户编号集合
}

/** 通话会话 Response VO */
export interface ImRtcCallRespVO {
  room: string // 业务通话编号
  livekitUrl: string // LiveKit Server WebSocket 地址；前端 connect 用
  token?: string // LiveKit 接入 Token
  conversationType: number // 会话类型，参见 ImConversationTypeEnum 枚举类
  mediaType: number // 媒体类型，参见 ImCallMediaTypeEnum 枚举类
  status: number // 状态，参见 ImCallStatusEnum 枚举类
  endReason?: number // 结束原因；仅 status=ENDED 时有值，参见 ImRtcCallEndReasonEnum 枚举类
  inviterId: number // 发起人编号
  groupId?: number // 群编号；群通话才有
  inviteeIds?: number[] // 被邀请人编号集合
  joinedUserIds?: number[] // 已加入房间的成员编号集合
}

/** 群活跃通话 Response VO；不含 token，胶囊条仅展示用 */
export interface ImRtcGroupCallRespVO {
  room: string // 业务通话编号
  groupId: number // 群编号
  mediaType: number // 媒体类型，参见 ImCallMediaTypeEnum 枚举类
  inviterId: number // 发起人编号
  joinedUserIds?: number[] // 已加入房间的用户编号集合
  inviteeIds?: number[] // 被邀请池；用于胶囊条展开时显示待加入头像
}

/** 创建新通话；私聊或群聊根据 conversationType 区分 */
export const createCall = (data: ImRtcCallCreateReqVO) => {
  return request.post<ImRtcCallRespVO>({ url: '/im/rtc/create', data })
}

/** 通话中追加邀请；仅群通话可用 */
export const inviteCall = (data: ImRtcCallInviteReqVO) => {
  return request.post<boolean>({ url: '/im/rtc/invite', data })
}

/** 加入已有群通话；用于胶囊条「加入」按钮 */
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

/** 取消邀请；主叫接通前调用 */
export const cancelCall = (room: string) => {
  return request.post<boolean>({ url: '/im/rtc/cancel', params: { room } })
}

/** 离开通话；接通后调用 */
export const leaveCall = (room: string) => {
  return request.post<boolean>({ url: '/im/rtc/leave', params: { room } })
}

/** 振铃超时检查；RUNNING 端 timer 兜底，触发后端立即扫描该 room 的超时 INVITING（接口静默） */
export const noAnswerCallCheck = (room: string) => {
  return request.post<boolean>({ url: '/im/rtc/no-answer-call-check', params: { room } })
}

/** 查询当前进行中的通话；目前仅群聊场景（胶囊条），返回 null 表示无活跃通话 */
export const getActiveCall = (groupId: number) => {
  return request.get<ImRtcGroupCallRespVO | null>({
    url: '/im/rtc/get-active-call',
    params: { groupId }
  })
}
