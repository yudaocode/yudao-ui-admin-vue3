import request from '@/config/axios'

/** 社交客户端分页 Request VO */
export interface SocialClientPageReqVO extends PageParam {
  name?: string // 应用名
  socialType?: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  userType?: number // 用户类型，参见 UserTypeEnum 枚举
  clientId?: string // 客户端编号
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 社交客户端创建/修改 Request VO */
export interface SocialClientSaveReqVO {
  id?: number // 编号
  name: string // 应用名
  socialType: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  userType: number // 用户类型，参见 UserTypeEnum 枚举
  clientId: string // 客户端编号
  clientSecret: string // 客户端密钥
  agentId?: string // 授权方的网页应用编号
  publicKey?: string // publicKey 公钥
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 社交客户端 Response VO */
export interface SocialClientRespVO {
  id: number // 编号
  name: string // 应用名
  socialType: number // 社交平台的类型，参见 SocialTypeEnum 枚举
  userType: number // 用户类型，参见 UserTypeEnum 枚举
  clientId: string // 客户端编号
  clientSecret: string // 客户端密钥
  agentId?: string // 授权方的网页应用编号
  publicKey?: string // publicKey 公钥
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询社交客户端分页 */
export const getSocialClientPage = async (params: SocialClientPageReqVO) => {
  return await request.get<PageResult<SocialClientRespVO[]>>({
    url: `/system/social-client/page`,
    params
  })
}

/** 查询社交客户端详情 */
export const getSocialClient = async (id: number) => {
  return await request.get<SocialClientRespVO>({ url: `/system/social-client/get?id=` + id })
}

/** 新增社交客户端 */
export const createSocialClient = async (data: SocialClientSaveReqVO) => {
  return await request.post<number>({ url: `/system/social-client/create`, data })
}

/** 修改社交客户端 */
export const updateSocialClient = async (data: SocialClientSaveReqVO) => {
  return await request.put<boolean>({ url: `/system/social-client/update`, data })
}

/** 删除社交客户端 */
export const deleteSocialClient = async (id: number) => {
  return await request.delete<boolean>({ url: `/system/social-client/delete?id=` + id })
}
