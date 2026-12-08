import request from '@/config/axios'

/** OAuth2 访问令牌分页 Request VO */
export interface OAuth2AccessTokenPageReqVO extends PageParam {
  userId?: number // 用户编号
  userType?: number // 用户类型，参见 UserTypeEnum 枚举
  clientId?: string // 客户端编号
}

/** OAuth2 访问令牌 Response VO */
export interface OAuth2AccessTokenRespVO {
  id: number // 编号
  accessToken: string // 访问令牌
  refreshToken: string // 刷新令牌
  userId: number // 用户编号
  userType: number // 用户类型，参见 UserTypeEnum 枚举
  clientId: string // 客户端编号
  createTime: Date // 创建时间
  expiresTime: Date // 过期时间
}

/** 查询访问令牌分页 */
export const getOAuth2TokenPage = async (params: OAuth2AccessTokenPageReqVO) => {
  return await request.get<PageResult<OAuth2AccessTokenRespVO[]>>({
    url: '/system/oauth2-token/page',
    params
  })
}

/** 删除访问令牌 */
export const deleteOAuth2Token = async (accessToken: string) => {
  return await request.delete<boolean>({
    url: '/system/oauth2-token/delete?accessToken=' + accessToken
  })
}
