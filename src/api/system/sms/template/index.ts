import request from '@/config/axios'

/** 短信模板分页 Request VO */
export interface SmsTemplatePageReqVO extends PageParam {
  type?: number // 短信类型，参见 SmsTemplateTypeEnum 枚举类
  status?: number // 开启状态，参见 CommonStatusEnum 枚举类
  code?: string // 模板编码，模糊匹配
  content?: string // 模板内容，模糊匹配
  apiTemplateId?: string // 短信 API 的模板编号，模糊匹配
  channelId?: number // 短信渠道编号
  createTime?: string[] // 创建时间
}

/** 短信模板创建/修改 Request VO */
export interface SmsTemplateSaveReqVO {
  id?: number // 编号
  type: number // 短信类型，参见 SmsTemplateTypeEnum 枚举类
  status: number // 开启状态，参见 CommonStatusEnum 枚举类
  code: string // 模板编码
  name: string // 模板名称
  content: string // 模板内容
  remark?: string // 备注
  apiTemplateId: string // 短信 API 的模板编号
  channelId: number // 短信渠道编号
}

/** 短信模板 Response VO */
export interface SmsTemplateRespVO {
  id: number // 编号
  type: number // 短信类型，参见 SmsTemplateTypeEnum 枚举类
  status: number // 开启状态，参见 CommonStatusEnum 枚举类
  code: string // 模板编码
  name: string // 模板名称
  content: string // 模板内容
  params?: string[] // 参数数组
  remark?: string // 备注
  apiTemplateId: string // 短信 API 的模板编号
  channelId: number // 短信渠道编号
  channelCode: string // 短信渠道编码
  createTime: Date // 创建时间
}

/** 短信模板的精简 Response VO */
export interface SmsTemplateSimpleRespVO {
  id: number // 编号
  name: string // 模板名称
  code: string // 模板编码
  status: number // 开启状态，参见 CommonStatusEnum 枚举类
}

/** 短信模板的发送 Request VO */
export interface SmsTemplateSendReqVO {
  mobile: string // 手机号
  templateCode: string // 模板编码
  templateParams?: Record<string, any> // 模板参数
}

/** 查询短信模板精简列表 */
export const getSimpleSmsTemplateList = async () => {
  return await request.get<SmsTemplateSimpleRespVO[]>({ url: '/system/sms-template/simple-list' })
}

/** 查询短信模板分页 */
export const getSmsTemplatePage = async (params: SmsTemplatePageReqVO) => {
  return await request.get<PageResult<SmsTemplateRespVO>>({
    url: '/system/sms-template/page',
    params
  })
}

/** 查询短信模板 */
export const getSmsTemplate = async (id: number) => {
  return await request.get<SmsTemplateRespVO>({ url: '/system/sms-template/get?id=' + id })
}

/** 新增短信模板 */
export const createSmsTemplate = async (data: SmsTemplateSaveReqVO) => {
  return await request.post<number>({ url: '/system/sms-template/create', data })
}

/** 更新短信模板 */
export const updateSmsTemplate = async (data: SmsTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/sms-template/update', data })
}

/** 删除短信模板 */
export const deleteSmsTemplate = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/sms-template/delete?id=' + id })
}

/** 批量删除短信模板 */
export const deleteSmsTemplateList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/sms-template/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 导出短信模板 Excel */
export const exportSmsTemplate = async (params: SmsTemplatePageReqVO) => {
  return await request.download<Blob>({ url: '/system/sms-template/export-excel', params })
}

/** 发送短信 */
export const sendSms = async (data: SmsTemplateSendReqVO) => {
  return await request.post<number>({ url: '/system/sms-template/send-sms', data })
}
