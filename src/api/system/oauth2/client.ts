import request from '@/config/axios'

/** OAuth2 客户端分页 Request VO */
export interface OAuth2ClientPageReqVO extends PageParam {
  name?: string // 应用名，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** OAuth2 客户端创建/修改 Request VO */
export interface OAuth2ClientSaveReqVO {
  id?: number // 编号
  clientId: string // 客户端编号
  secret: string // 客户端密钥
  name: string // 应用名
  logo: string // 应用图标
  description?: string // 应用描述
  status: number // 状态，参见 CommonStatusEnum 枚举
  accessTokenValiditySeconds: number // 访问令牌的有效期
  refreshTokenValiditySeconds: number // 刷新令牌的有效期
  redirectUris: string[] // 可重定向的 URI 地址
  authorizedGrantTypes: string[] // 授权类型，参见 OAuth2GrantTypeEnum 枚举
  scopes?: string[] // 授权范围
  autoApproveScopes?: string[] // 自动通过的授权范围
  authorities?: string[] // 权限
  resourceIds?: string[] // 资源
  additionalInformation?: string // 附加信息
}

/** OAuth2 客户端 Response VO */
export interface OAuth2ClientRespVO {
  id: number // 编号
  clientId: string // 客户端编号
  secret: string // 客户端密钥
  name: string // 应用名
  logo: string // 应用图标
  description?: string // 应用描述
  status: number // 状态，参见 CommonStatusEnum 枚举
  accessTokenValiditySeconds: number // 访问令牌的有效期
  refreshTokenValiditySeconds: number // 刷新令牌的有效期
  redirectUris: string[] // 可重定向的 URI 地址
  authorizedGrantTypes: string[] // 授权类型，参见 OAuth2GrantTypeEnum 枚举
  scopes?: string[] // 授权范围
  autoApproveScopes?: string[] // 自动通过的授权范围
  authorities?: string[] // 权限
  resourceIds?: string[] // 资源
  additionalInformation?: string // 附加信息
  createTime: Date // 创建时间
}

/** 查询 OAuth2 客户端分页 */
export const getOAuth2ClientPage = async (params: OAuth2ClientPageReqVO) => {
  return await request.get<PageResult<OAuth2ClientRespVO[]>>({
    url: '/system/oauth2-client/page',
    params
  })
}

/** 查询 OAuth2 客户端详情 */
export const getOAuth2Client = async (id: number) => {
  return await request.get<OAuth2ClientRespVO>({ url: '/system/oauth2-client/get?id=' + id })
}

/** 新增 OAuth2 客户端 */
export const createOAuth2Client = async (data: OAuth2ClientSaveReqVO) => {
  return await request.post<number>({ url: '/system/oauth2-client/create', data })
}

/** 修改 OAuth2 客户端 */
export const updateOAuth2Client = async (data: OAuth2ClientSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/oauth2-client/update', data })
}

/** 删除 OAuth2 客户端 */
export const deleteOAuth2Client = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/oauth2-client/delete?id=' + id })
}

/** 批量删除 OAuth2 客户端 */
export const deleteOAuth2ClientList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/oauth2-client/delete-list',
    params: { ids: ids.join(',') }
  })
}
