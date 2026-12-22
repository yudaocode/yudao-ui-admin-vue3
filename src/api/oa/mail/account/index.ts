import request from '@/config/axios'

/** 企业邮箱账号 Response VO */
export interface OaMailAccountRespVO {
  id?: number // 账号编号
  providerId: number // 服务配置编号
  mail: string // 邮箱地址
  userName?: string // 归属人姓名
  username: string // 登录用户名
  defaultStatus: boolean // 是否默认发件账号
  status: number // 状态
}

/** 企业邮箱账号新增/修改 Request VO */
export interface OaMailAccountSaveReqVO {
  id?: number // 账号编号
  providerId: number | undefined // 服务配置编号
  mail: string // 邮箱地址
  username: string // 登录用户名
  password?: string // 密码或授权码，新增时必填，修改时留空表示不变
  defaultStatus: boolean // 是否默认发件账号
  status: number // 状态
}

/** 查询当前租户邮箱地址精简列表 */
export const getSimpleMailAccountList = () => {
  return request.get<OaMailAccountRespVO[]>({ url: '/oa/mail-account/simple-list' })
}

/** 查询本人账号列表 */
export const getMailAccountList = (status?: number) => {
  return request.get<OaMailAccountRespVO[]>({ url: '/oa/mail-account/list', params: { status } })
}

/** 查询本人账号 */
export const getMailAccount = (id: number) => {
  return request.get<OaMailAccountRespVO>({ url: '/oa/mail-account/get', params: { id } })
}

/** 绑定本人账号 */
export const createMailAccount = (data: OaMailAccountSaveReqVO) => {
  return request.post<number>({ url: '/oa/mail-account/create', data })
}

/** 更新本人账号 */
export const updateMailAccount = (data: OaMailAccountSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/mail-account/update', data })
}

/** 设置默认账号 */
export const updateMailAccountDefault = (id: number) => {
  return request.put<boolean>({ url: '/oa/mail-account/update-default', params: { id } })
}

/** 移除绑定 */
export const deleteMailAccount = (id: number) => {
  return request.delete<boolean>({ url: '/oa/mail-account/delete', params: { id } })
}

/** 测试连接，不发送邮件 */
export const testMailAccountConnection = (id: number) => {
  return request.post<Record<string, boolean>>({
    url: '/oa/mail-account/test-connection',
    params: { id },
    timeout: 60000
  })
}
