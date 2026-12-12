import { ImContentType, ImConversationType } from '@/utils/constants'

/** 判断是否「群广播事件」：[GROUP_CREATE, GROUP_BANNED] 段位都算，仅 GROUP_MEMBER_SETTING_UPDATE 是个人信号排除 */
export function isGroupNotification(type: number): boolean {
  return (
    type >= ImContentType.GROUP_CREATE &&
    type <= ImContentType.GROUP_BANNED &&
    type !== ImContentType.GROUP_MEMBER_SETTING_UPDATE
  )
}

/** 判断是否「好友通知事件」：1201-1210 段位 */
export function isFriendNotification(type: number): boolean {
  return type >= ImContentType.FRIEND_REQUEST_APPROVED && type <= ImContentType.FRIEND_UPDATE
}

/** 判断是否「加群申请通知事件」：1503/1505/1506 */
export function isGroupRequestNotification(type: number): boolean {
  return (
    type === ImContentType.GROUP_REQUEST_RECEIVED ||
    type === ImContentType.GROUP_REQUEST_APPROVED ||
    type === ImContentType.GROUP_REQUEST_REJECTED
  )
}

/** 判断是否「会话内的好友事件气泡」：FRIEND_ADD / FRIEND_DELETE 直接渲染成灰色提示，与群事件同处理 */
export function isFriendChatTip(type: number): boolean {
  return type === ImContentType.FRIEND_ADD || type === ImContentType.FRIEND_DELETE
}

/** 判断是否「会话内的通话事件气泡」：RTC_CALL_START / RTC_CALL_END 渲染成灰色提示 */
export function isRtcCallTip(type: number): boolean {
  return type === ImContentType.RTC_CALL_START || type === ImContentType.RTC_CALL_END
}

/**
 * IM 普通内容类型集合（normal vs event 二分；与后端 ImContentTypeEnum.normal 字段语义一致）
 *
 * 这个集合在多处被复用，新增类型前先确认所有副作用都符合预期：
 * 1. 后端发送入口校验（Im{Private,Group}MessageSendReqVO.isNormalType）—— 用户发送的内容类型必须 normal=true
 * 2. 前端接收侧未读 / 提示音（websocketStore）—— normal 消息计入会话未读数 + 触发声音
 * 3. 前端会话列表 lastType / @ 标签（ConversationItem）—— 只有 normal 才算「最后一条聊天消息」
 * 4. 前端群消息置顶菜单（MessageItem.vue 的 canPin）—— normal 才允许群主 / 管理员置顶
 *
 * 名片（CARD）/ 表情（FACE）都是「用户主动发的聊天消息」，1/2/3 都符合预期；4 同时放开 = 群主可置顶，语义合理
 */
const ImContentTypeNormals: number[] = [
  ImContentType.TEXT,
  ImContentType.IMAGE,
  ImContentType.FILE,
  ImContentType.VOICE,
  ImContentType.VIDEO,
  ImContentType.CARD,
  ImContentType.FACE,
  ImContentType.MERGE,
  ImContentType.MATERIAL // 频道素材计入未读数 + 进会话列表
]

/** 判断是否"普通消息" */
export function isNormalMessage(type: number): boolean {
  return ImContentTypeNormals.includes(type)
}

/** IM 媒体内容类型集合：发送依赖本地 File 上传，刷新后 _localFile 丢失即不可恢复 */
const ImContentTypeMedia: number[] = [
  ImContentType.IMAGE,
  ImContentType.FILE,
  ImContentType.VOICE,
  ImContentType.VIDEO
]

/** 判断是否「媒体消息」：图片 / 文件 / 语音 / 视频 */
export function isMediaMessageType(type: number): boolean {
  return ImContentTypeMedia.includes(type)
}

/** 是否私聊会话；同时收窄类型 */
export function isPrivateConversation(type: number | undefined): boolean {
  return type === ImConversationType.PRIVATE
}

/** 是否群聊会话；同时收窄类型 */
export function isGroupConversation(type: number | undefined): boolean {
  return type === ImConversationType.GROUP
}

/** 是否频道会话；同时收窄类型 */
export function isChannelConversation(type: number | undefined): boolean {
  return type === ImConversationType.CHANNEL
}

/**
 * IM 通话 UI 阶段；前端独有，用于驱动 inviting / incoming / running 三种弹窗切换；
 * 跟后端 ImRtcCallStatus 不是 1:1 映射，stage 多了「自己是主叫还是被叫」的角色维度
 */
export const ImRtcCallStage = {
  IDLE: 'idle', // 空闲；后端无对应（本端无活跃通话）
  INVITING: 'inviting', // 主叫等待对方接受；对应后端 ImRtcCallStatus.CREATED（自己是主叫）
  INCOMING: 'incoming', // 被叫来电响铃；对应后端 ImRtcCallStatus.CREATED（自己是被叫）
  RUNNING: 'running' // 通话中；对应后端 ImRtcCallStatus.RUNNING
} as const

/** ImRtcCallStage 取值类型 */
export type ImRtcCallStageValue = (typeof ImRtcCallStage)[keyof typeof ImRtcCallStage]

/** IM WebSocket 外层帧类型 */
export const ImWebSocketMessageType = {
  NOTIFICATION: 'im-notification' // IM 通知
} as const

/** 加群来源（对齐后端 ImGroupAddSourceEnum） */
export const ImGroupAddSource = {
  SEARCH: 1, // 搜索
  INVITE: 2, // 邀请
  QR_CODE: 3, // 扫码
  SHARE_LINK: 4 // 分享链接
} as const

/** @全体成员 的展示名（对齐微信 PC） */
export const IM_AT_ALL_NICKNAME = '所有人'

/** 转发模式：SINGLE 逐条原样转 / MERGE 打包成 MergeMessage */
export const ImForwardMode = {
  SINGLE: 'single',
  MERGE: 'merge'
} as const

/** ImForwardMode 取值类型 */
export type ImForwardModeValue = (typeof ImForwardMode)[keyof typeof ImForwardMode]
