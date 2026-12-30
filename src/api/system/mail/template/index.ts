import request from '@/config/axios'

/** 邮件模版分页 Request VO */
export interface MailTemplatePageReqVO extends PageParam {
  status?: number // 状态，参见 CommonStatusEnum 枚举
  code?: string // 标识，模糊匹配
  name?: string // 名称，模糊匹配
  accountId?: number // 账号编号
  createTime?: string[] // 创建时间
}

/** 邮件模版创建/修改 Request VO */
export interface MailTemplateSaveReqVO {
  id?: number // 编号
  name: string // 模版名称
  code: string // 模版编号
  accountId: number // 发送的邮箱账号编号
  nickname?: string // 发送人名称
  title: string // 标题
  content: string // 内容
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
}

/** 邮件模版 Response VO */
export interface MailTemplateRespVO {
  id: number // 编号
  name: string // 模版名称
  code: string // 模版编号
  accountId: number // 发送的邮箱账号编号
  nickname?: string // 发送人名称
  title: string // 标题
  content: string // 内容
  params?: string[] // 参数数组
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 邮件模版的精简 Response VO */
export interface MailTemplateSimpleRespVO {
  id: number // 模版编号
  name: string // 模版名字
  code: string // 模版编码
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 邮件发送 Request VO */
export interface MailTemplateSendReqVO {
  toMails: string[] // 接收邮箱
  ccMails?: string[] // 抄送邮箱
  bccMails?: string[] // 密送邮箱
  templateCode: string // 模板编码
  templateParams?: Record<string, any> // 模板参数
}

/** 查询邮件模版精简列表 */
export const getSimpleMailTemplateList = async () => {
  return await request.get<MailTemplateSimpleRespVO[]>({
    url: '/system/mail-template/simple-list'
  })
}

/** 查询邮件模版分页 */
export const getMailTemplatePage = async (params: MailTemplatePageReqVO) => {
  return await request.get<PageResult<MailTemplateRespVO>>({
    url: '/system/mail-template/page',
    params
  })
}

/** 查询邮件模版 */
export const getMailTemplate = async (id: number) => {
  return await request.get<MailTemplateRespVO>({ url: '/system/mail-template/get?id=' + id })
}

/** 新增邮件模版 */
export const createMailTemplate = async (data: MailTemplateSaveReqVO) => {
  return await request.post<number>({ url: '/system/mail-template/create', data })
}

/** 更新邮件模版 */
export const updateMailTemplate = async (data: MailTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: '/system/mail-template/update', data })
}

/** 删除邮件模版 */
export const deleteMailTemplate = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/mail-template/delete?id=' + id })
}

/** 批量删除邮件模版 */
export const deleteMailTemplateList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/mail-template/delete-list',
    params: { ids: ids.join(',') }
  })
}

/** 发送邮件 */
export const sendMail = async (data: MailTemplateSendReqVO) => {
  return await request.post<number>({ url: '/system/mail-template/send-mail', data })
}
