import request from '@/config/axios'

/** 邮箱日志分页 Request VO */
export interface MailLogPageReqVO extends PageParam {
  userId?: number // 用户编号
  userType?: number // 用户类型，参见 UserTypeEnum 枚举
  toMail?: string // 接收邮箱地址，模糊匹配
  accountId?: number // 邮箱账号编号
  templateId?: number // 模板编号
  sendStatus?: number // 发送状态，参见 MailSendStatusEnum 枚举
  sendTime?: string[] // 发送时间
}

/** 邮件日志 Response VO */
export interface MailLogRespVO {
  id: number // 编号
  userId?: number // 用户编号
  userType?: number // 用户类型，参见 UserTypeEnum 枚举
  toMails: string[] // 接收邮箱地址
  ccMails: string[] // 抄送邮箱地址
  bccMails: string[] // 密送邮箱地址
  accountId: number // 邮箱账号编号
  fromMail: string // 发送邮箱地址
  templateId: number // 模板编号
  templateCode: string // 模板编码
  templateNickname?: string // 模版发送人名称
  templateTitle: string // 邮件标题
  templateContent: string // 邮件内容
  templateParams: Record<string, any> // 邮件参数
  sendStatus: number // 发送状态，参见 MailSendStatusEnum 枚举
  sendTime?: Date // 发送时间
  sendMessageId?: string // 发送返回的消息 ID
  sendException?: string // 发送异常
  createTime: Date // 创建时间
}

/** 查询邮件日志分页 */
export const getMailLogPage = async (params: MailLogPageReqVO) => {
  return await request.get<PageResult<MailLogRespVO[]>>({ url: '/system/mail-log/page', params })
}

/** 查询邮件日志详情 */
export const getMailLog = async (id: number) => {
  return await request.get<MailLogRespVO>({ url: '/system/mail-log/get?id=' + id })
}
