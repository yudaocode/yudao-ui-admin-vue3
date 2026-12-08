import request from '@/config/axios'

/** 管理后台 - IM 群聊分页 Request VO */
export interface ImGroupManagerPageReqVO extends PageParam {
  name?: string // 群名称，模糊匹配
  ownerUserId?: number // 群主用户编号
  status?: number // 群状态，参见 CommonStatusEnum 枚举类（0 正常 / 1 已解散）
  banned?: boolean // 是否封禁
  createTime?: string[] // 创建时间
}

/** 管理后台 - IM 群聊封禁 Request VO */
export interface ImGroupManagerBanReqVO {
  id: number // 群编号
  reason: string // 封禁原因
}

/** 管理后台 - IM 群聊 Response VO */
export interface ImGroupManagerRespVO {
  id: number // 群编号
  name: string // 群名称
  avatar?: string // 群头像
  notice?: string // 群公告
  ownerUserId: number // 群主用户编号
  ownerNickname?: string // 群主昵称
  memberCount: number // 群成员数量
  status: number // 群状态，参见 CommonStatusEnum 枚举类
  dissolvedTime?: Date // 解散时间
  banned: boolean // 是否封禁
  mutedAll?: boolean // 是否全群禁言
  bannedReason?: string // 封禁原因
  bannedTime?: Date // 封禁时间
  createTime: Date // 创建时间
}

/** 管理后台 - IM 群成员 Response VO */
export interface ImGroupMemberManagerRespVO {
  userId: number // 用户编号
  nickname?: string // 用户昵称
  avatar?: string // 用户头像
  displayUserName?: string // 组内显示名
  groupRemark?: string // 群备注
  silent?: boolean // 是否免打扰
  status?: number // 成员状态，参见 CommonStatusEnum 枚举类
  role?: number // 成员角色；1=群主 2=管理员 3=普通成员，参见 ImGroupMemberRoleEnum 枚举类
  joinTime?: Date // 入群时间
  quitTime?: Date // 退群时间
  muteEndTime?: Date // 禁言到期时间
}

/** 获得群分页 */
export const getManagerGroupPage = async (params: ImGroupManagerPageReqVO) => {
  return await request.get<PageResult<ImGroupManagerRespVO[]>>({
    url: '/im/manager/group/page',
    params
  })
}

/** 获得群详情 */
export const getManagerGroup = async (id: number) => {
  return await request.get<ImGroupManagerRespVO>({ url: '/im/manager/group/get', params: { id } })
}

/** 封禁群 */
export const banManagerGroup = async (data: ImGroupManagerBanReqVO) => {
  return await request.put<boolean>({ url: '/im/manager/group/ban', data })
}

/** 解封群 */
export const unbanManagerGroup = async (id: number) => {
  return await request.put<boolean>({ url: '/im/manager/group/unban', params: { id } })
}

/** 解散群 */
export const dissolveManagerGroup = async (id: number) => {
  return await request.delete<boolean>({ url: '/im/manager/group/dissolve', params: { id } })
}

/** 获得群成员列表（含已退群成员，由前端按需过滤） */
export const getManagerGroupMemberList = async (groupId: number) => {
  return await request.get<ImGroupMemberManagerRespVO[]>({
    url: '/im/manager/group/member/list',
    params: { groupId }
  })
}
