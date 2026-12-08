import request from '@/config/axios'

/** 社交用户分页 Request VO */
export interface SocialUserPageReqVO extends PageParam {
  type?: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  nickname?: string // 用户昵称
  openid?: string // 社交 openid
  createTime?: string[] // 创建时间
}

/** 社交用户 Response VO */
export interface SocialUserRespVO {
  id: number // 主键(自增策略)
  type: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  openid: string // 社交 openid
  token: string // 社交 token
  rawTokenInfo: string // 原始 Token 数据，一般是 JSON 格式
  nickname: string // 用户昵称
  avatar?: string // 用户头像
  rawUserInfo: string // 原始用户数据，一般是 JSON 格式
  code: string // 最后一次的认证 code
  state: string // 最后一次的认证 state
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** 社交绑定 Request VO，使用 code 授权码 */
export interface SocialUserBindReqVO {
  type: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  code: string // 授权码
  state: string // state
}

/** 取消社交绑定 Request VO */
export interface SocialUserUnbindReqVO {
  type: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  openid: string // 社交用户的 openid
}

/** 查询社交用户分页 */
export const getSocialUserPage = async (params: SocialUserPageReqVO) => {
  return await request.get<PageResult<SocialUserRespVO[]>>({
    url: `/system/social-user/page`,
    params
  })
}

/** 查询社交用户详情 */
export const getSocialUser = async (id: number) => {
  return await request.get<SocialUserRespVO>({ url: `/system/social-user/get?id=` + id })
}

/** 社交绑定，使用 code 授权码 */
export const bindSocialUser = async (data: SocialUserBindReqVO) => {
  return await request.post<boolean>({ url: '/system/social-user/bind', data })
}

/** 取消社交绑定 */
export const unbindSocialUser = async (data: SocialUserUnbindReqVO) => {
  return await request.delete<boolean>({ url: '/system/social-user/unbind', data })
}

/** 获得绑定社交用户列表 */
export const getBindSocialUserList = async () => {
  return await request.get<
    Pick<SocialUserRespVO, 'avatar' | 'id' | 'nickname' | 'openid' | 'type'>[]
  >({ url: '/system/social-user/get-bind-list' })
}
