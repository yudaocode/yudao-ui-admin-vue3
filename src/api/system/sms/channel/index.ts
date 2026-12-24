import request from '@/config/axios'

/** 短信渠道分页 Request VO */
export interface SmsChannelPageReqVO extends PageParam {
  status?: number // 启用状态，参见 CommonStatusEnum 枚举
  signature?: string // 短信签名，模糊匹配
  createTime?: string[] // 创建时间
}

/** 短信渠道创建/修改 Request VO */
export interface SmsChannelSaveReqVO {
  id?: number // 编号
  signature: string // 短信签名
  code: string // 渠道编码，参见 SmsChannelEnum 枚举
  status: number // 启用状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  apiKey: string // 短信 API 的账号
  apiSecret?: string // 短信 API 的密钥
  callbackUrl?: string // 短信发送回调 URL
}

/** 短信渠道 Response VO */
export interface SmsChannelRespVO {
  id: number // 编号
  signature: string // 短信签名
  code: string // 渠道编码，参见 SmsChannelEnum 枚举
  status: number // 启用状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  apiKey: string // 短信 API 的账号
  apiSecret?: string // 短信 API 的密钥
  callbackUrl?: string // 短信发送回调 URL
  createTime: Date // 创建时间
}

/** 短信渠道的精简 Response VO */
export interface SmsChannelSimpleRespVO {
  id: number // 编号
  signature: string // 短信签名
  code: string // 渠道编码，参见 SmsChannelEnum 枚举
  status: number // 启用状态，参见 CommonStatusEnum 枚举
}

/** 查询短信渠道分页 */
export const getSmsChannelPage = async (params: SmsChannelPageReqVO) => {
  return await request.get<PageResult<SmsChannelRespVO>>({
    url: '/system/sms-channel/page',
    params
  })
}

/** 查询短信渠道精简列表 */
export const getSimpleSmsChannelList = async () => {
  return await request.get<SmsChannelSimpleRespVO[]>({ url: '/system/sms-channel/simple-list' })
}

/** 查询短信渠道 */
export const getSmsChannel = async (id: number) => {
  return await request.get<SmsChannelRespVO>({ url: '/system/sms-channel/get?id=' + id })
}

/** 新增短信渠道 */
export const createSmsChannel = async (data: SmsChannelSaveReqVO) => {
  return await request.post<number>({ url: '/system/sms-channel/create', data })
}

/** 更新短信渠道 */
export const updateSmsChannel = async (data: SmsChannelSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/sms-channel/update', data })
}

/** 删除短信渠道 */
export const deleteSmsChannel = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/sms-channel/delete?id=' + id })
}

/** 批量删除短信渠道 */
export const deleteSmsChannelList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/sms-channel/delete-list',
    params: { ids: ids.join(',') }
  })
}
