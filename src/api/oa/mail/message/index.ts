import request from '@/config/axios'

/** 企业邮箱邮件 Response VO */
export interface OaMailMessageRespVO {
  id: number // 邮件编号
  accountId: number // 邮箱账号编号
  folderId: number // 文件夹编号
  subject: string // 主题
  sender?: string // 发件人
  recipients?: string[] // 收件人
  ccs?: string[] // 抄送人
  receiveTime?: Date // 接收时间
  readStatus: boolean // 是否已读
  hasAttach: boolean // 是否有附件
  size?: number // 邮件大小，单位字节
  content?: string // 安全 HTML 正文
  replyTos?: string[] // 回复地址
  attachments?: {
    part: string // MIME 部件路径
    name: string // 附件名称
    size: number // 附件大小，单位字节
  }[] // 附件信息
}

/** 写信预填 Response VO */
export interface OaMailMessageComposeRespVO {
  accountId: number // 邮箱账号编号
  draftId?: number // 原草稿编号，编辑草稿时返回
  recipients?: string[] // 收件人
  ccs?: string[] // 抄送人
  subject?: string // 主题
  content?: string // 正文 HTML
  sourceId?: number // 回复或转发的原邮件编号
  mode: string // 写信方式，编辑草稿时返回 new
  attachmentParts?: string[] // 保留的原附件路径，编辑草稿和转发时返回
  attachments?: OaMailMessageRespVO['attachments'] // 原邮件附件，编辑草稿和转发时返回
}

/** 邮件分页 Request VO */
export interface OaMailMessagePageReqVO extends PageParam {
  accountId?: number // 邮箱账号编号
  folderKey?: string // 文件夹类型
  keyword?: string // 主题或发件人
  readStatus?: boolean // 是否已读
  hasAttach?: boolean // 是否有附件
}

/** 全量同步远端邮件索引，不受列表分页条件影响 */
export const syncMailMessageList = (accountId: number) => {
  return request.post<number>({
    url: '/oa/mail-message/sync',
    params: { accountId },
    timeout: 300000
  })
}

/** 查询邮件分页 */
export const getMailMessagePage = (params: OaMailMessagePageReqVO) => {
  return request.get<PageResult<OaMailMessageRespVO>>({ url: '/oa/mail-message/page', params })
}

/** 查询邮件详情 */
export const getMailMessage = (id: number) => {
  return request.get<OaMailMessageRespVO>({
    url: '/oa/mail-message/get',
    params: { id },
    timeout: 60000
  })
}

/** 修改已读状态 */
export const updateMailMessageRead = (id: number, readStatus: boolean) => {
  return request.put<boolean>({
    url: '/oa/mail-message/update-read',
    params: { id, readStatus },
    timeout: 60000
  })
}

/** 恢复已删除邮件到收件箱 */
export const restoreMailMessage = (id: number) => {
  return request.put<boolean>({ url: '/oa/mail-message/restore', params: { id } })
}

/** 删除邮件 */
export const deleteMailMessage = (id: number) => {
  return request.delete<boolean>({ url: '/oa/mail-message/delete', params: { id }, timeout: 60000 })
}

/** 保存草稿 */
export const saveMailMessageDraft = (data: FormData) => {
  return request.post<number>({
    headersType: 'multipart/form-data',
    url: '/oa/mail-message/save-draft',
    data,
    timeout: 120000
  })
}

/** 发送邮件，不自动重试 */
export const sendMailMessage = (data: FormData) => {
  return request.post<string>({
    headersType: 'multipart/form-data',
    url: '/oa/mail-message/send',
    data,
    timeout: 120000
  })
}

/** 获得写信预填数据 */
export const getMailMessageCompose = (id: number, mode: string) => {
  return request.get<OaMailMessageComposeRespVO>({
    url: '/oa/mail-message/compose',
    params: { id, mode },
    timeout: 60000
  })
}

/** 下载本人邮件附件 */
export const downloadMailMessageAttachment = (id: number, part: string) => {
  return request.download({
    url: '/oa/mail-message/attachment',
    params: { id, part },
    timeout: 60000
  })
}
