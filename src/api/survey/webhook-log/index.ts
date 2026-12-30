import request from '@/config/axios'

/** Webhook 测试 Request VO */
export interface SurveyWebhookTestReqVO {
  surveyId: number // 问卷编号
  webhookId?: string // 订阅编号，未填写地址或密钥时使用已保存的配置
  preset: number // 渠道预设，参见 SurveyWebhookPresetEnum 枚举
  method?: string // 请求方式，参见 SurveyWebhookMethodEnum 枚举；缺省时使用已保存的配置
  url?: string // 推送地址
  secret?: string // 密钥
}

/** Webhook 测试 Response VO */
export interface SurveyWebhookTestRespVO {
  success: boolean // 是否成功
  httpStatus: number | null // HTTP 状态码
  platformCode: string | null // 平台返回码
  message: string // 结果说明
  costMs: number // 耗时，单位毫秒
}

/** Webhook 投递日志分页 Request VO */
export interface SurveyWebhookLogPageReqVO extends PageParam {
  surveyId: number // 问卷编号
  webhookId?: string // 订阅编号
  status?: number // 状态，参见 SurveyWebhookLogStatusEnum 枚举
}

/** Webhook 投递日志 Response VO */
export interface SurveyWebhookLogRespVO {
  id: number // 投递编号
  surveyId: number // 问卷编号
  webhookId: string // 订阅编号
  preset: number // 渠道预设，参见 SurveyWebhookPresetEnum 枚举
  eventType: number // 事件类型，参见 SurveyWebhookEventEnum 枚举
  answerId: number // 答卷编号
  requestUrl: string // 推送地址，已打码
  status: number // 状态，参见 SurveyWebhookLogStatusEnum 枚举
  httpStatus: number | null // HTTP 状态码
  sendCount: number // 已发送次数
  nextRetryTime: Date | null // 下次重试时间
  responseBody: string | null // 响应摘要
  errorMessage: string | null // 错误信息
  lastSendTime: Date | null // 最后发送时间
  createTime: Date // 创建时间
}

/** 测试 Webhook 推送 */
export const testSurveyWebhook = async (data: SurveyWebhookTestReqVO) => {
  return await request.post<SurveyWebhookTestRespVO>({ url: '/survey/webhook-log/test', data })
}

/** 查询 Webhook 投递日志分页 */
export const getSurveyWebhookLogPage = async (params: SurveyWebhookLogPageReqVO) => {
  return await request.get<PageResult<SurveyWebhookLogRespVO>>({
    url: '/survey/webhook-log/page',
    params
  })
}

/** 查询 Webhook 投递日志 */
export const getSurveyWebhookLog = async (id: number) => {
  return await request.get<SurveyWebhookLogRespVO>({ url: '/survey/webhook-log/get?id=' + id })
}

/** 重新推送 Webhook 投递日志 */
export const resendSurveyWebhookLog = async (id: number) => {
  return await request.put<boolean>({ url: '/survey/webhook-log/resend?id=' + id })
}
