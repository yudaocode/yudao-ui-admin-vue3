import request from '@/config/axios'

/** 查询服务配置精简列表 */
export const getSimpleMailProviderList = () =>
  request.get<OaMailProviderRespVO[]>({ url: '/oa/mail-provider/simple-list' })

export interface MailConnectionConfig {
  host: string // 服务器域名
  port: number // 服务器端口
  sslEnable: boolean // 是否开启 SSL
  starttlsEnable: boolean // 是否开启 STARTTLS
}

/** 邮箱服务配置 Response VO */
export interface OaMailProviderRespVO {
  id?: number // 服务配置编号
  name: string // 名称
  imap: MailConnectionConfig // 收信连接
  smtp: MailConnectionConfig // 发信连接
  status: number // 状态
}

/** 企业邮箱服务配置新增/修改 Request VO */
export interface OaMailProviderSaveReqVO {
  id?: number // 服务配置编号
  name: string // 名称
  imap: MailConnectionConfig // 收信连接
  smtp: MailConnectionConfig // 发信连接
  status: number // 状态
}

/** 查询服务配置列表 */
export const getMailProviderList = (status?: number) =>
  request.get<OaMailProviderRespVO[]>({ url: '/oa/mail-provider/list', params: { status } })

/** 查询服务配置 */
export const getMailProvider = (id: number) =>
  request.get<OaMailProviderRespVO>({ url: '/oa/mail-provider/get', params: { id } })

/** 新增服务配置 */
export const createMailProvider = (data: OaMailProviderSaveReqVO) =>
  request.post<number>({ url: '/oa/mail-provider/create', data })

/** 更新服务配置 */
export const updateMailProvider = (data: OaMailProviderSaveReqVO) =>
  request.put<boolean>({ url: '/oa/mail-provider/update', data })

/** 删除服务配置 */
export const deleteMailProvider = (id: number) =>
  request.delete<boolean>({ url: '/oa/mail-provider/delete', params: { id } })
