import request from '@/config/axios'

/** 管理后台 - 公众号账号分页 Request VO */
export interface MpAccountPageReqVO extends PageParam {
  name?: string // 公众号名称，模糊匹配
  account?: string // 公众号账号，模糊匹配
  appId?: string // 公众号 appId，模糊匹配
}

/** 管理后台 - 公众号账号创建 Request VO */
export interface MpAccountCreateReqVO {
  name: string // 公众号名称
  account: string // 公众号微信号
  appId: string // 公众号 appId
  appSecret: string // 公众号密钥
  token: string // 公众号 token
  aesKey?: string // 加密密钥
  remark?: string // 备注
}

/** 管理后台 - 公众号账号更新 Request VO */
export interface MpAccountUpdateReqVO extends MpAccountCreateReqVO {
  id: number // 编号
}

/** 管理后台 - 公众号账号 Response VO */
export interface MpAccountRespVO {
  name: string // 公众号名称
  account: string // 公众号微信号
  appId: string // 公众号 appId
  appSecret: string // 公众号密钥
  token: string // 公众号 token
  aesKey?: string // 加密密钥
  remark?: string // 备注
  id: number // 编号
  qrCodeUrl?: string // 二维码图片URL
  createTime: Date // 创建时间
}

/** 管理后台 - 公众号账号精简信息 Response VO */
export interface MpAccountSimpleRespVO {
  id: number // 编号
  name: string // 公众号名称
}

/** 创建公众号账号 */
export const createAccount = async (data: MpAccountCreateReqVO) => {
  return await request.post<number>({ url: '/mp/account/create', data })
}

/** 更新公众号账号 */
export const updateAccount = async (data: MpAccountUpdateReqVO) => {
  return request.put<boolean>({ url: '/mp/account/update', data: data })
}

/** 删除公众号账号 */
export const deleteAccount = async (id: number) => {
  return request.delete<boolean>({ url: '/mp/account/delete?id=' + id, method: 'delete' })
}

/** 获得公众号账号 */
export const getAccount = async (id: number) => {
  return request.get<MpAccountRespVO>({ url: '/mp/account/get?id=' + id })
}

/** 获得公众号账号分页 */
export const getAccountPage = async (query: MpAccountPageReqVO) => {
  return request.get<PageResult<MpAccountRespVO[]>>({ url: '/mp/account/page', params: query })
}

/** 获取公众号账号精简信息列表 */
export const getSimpleAccountList = async () => {
  return request.get<MpAccountSimpleRespVO[]>({ url: '/mp/account/list-all-simple' })
}

/** 生成公众号二维码 */
export const generateAccountQrCode = async (id: number) => {
  return request.put<boolean>({ url: '/mp/account/generate-qr-code?id=' + id })
}

/** 清空公众号 API 配额 */
export const clearAccountQuota = async (id: number) => {
  return request.put<boolean>({ url: '/mp/account/clear-quota?id=' + id })
}
