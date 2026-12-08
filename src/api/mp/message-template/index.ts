import request from '@/config/axios'

/** 管理后台 - 公众号模版消息列表 Request VO */
export interface MpMessageTemplateListReqVO {
  accountId: number // 公众号账号的编号
}

/** 管理后台 - 公众号模版消息 Response VO */
export interface MpMessageTemplateRespVO {
  id: number // 模版主键
  accountId: number // 公众号账号的编号
  appId: string // appId
  templateId: string // 公众号模板ID
  title: string // 标题
  content: string // 模板内容
  example?: string // 模板示例
  primaryIndustry?: string // 模板所属行业的一级行业
  deputyIndustry?: string // 模板所属行业的二级行业
  createTime: Date // 创建时间
}

/** 管理后台 - 公众号消息模版发送 Request VO */
export interface MpMessageTemplateSendReqVO {
  id: number // 模版主键
  userId: number // 公众号粉丝的编号
  url?: string // 模板跳转链接
  miniprogram?: string // 跳转小程序时填写
  data?: Record<string, string> // 模板内容
}

/** 获得模版消息列表 */
export const getMessageTemplateList = async (params: MpMessageTemplateListReqVO) => {
  return await request.get<MpMessageTemplateRespVO[]>({ url: `/mp/message-template/list`, params })
}

/** 删除消息模板 */
export const deleteMessageTemplate = async (id: number) => {
  return await request.delete<boolean>({ url: `/mp/message-template/delete?id=` + id })
}

/** 同步公众号模板 */
export const syncMessageTemplate = async (accountId: number) => {
  return await request.post<boolean>({ url: `/mp/message-template/sync?accountId=` + accountId })
}

/** 发送消息模板 */
export const sendMessageTemplate = async (data: MpMessageTemplateSendReqVO) => {
  return await request.post<boolean>({ url: `/mp/message-template/send`, data })
}
