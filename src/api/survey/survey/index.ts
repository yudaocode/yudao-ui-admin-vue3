import type {
  SurveyEvaluationConfig,
  SurveyOption,
  SurveyOptionHttp,
  SurveyQuestion,
  SurveySchema
} from '@/api/survey/types'

import { EventStreamContentType, fetchEventSource } from '@microsoft/fetch-event-source'

import request from '@/config/axios'
import { config } from '@/config/axios/config'
import { getAccessToken, getTenantId, getVisitTenantId } from '@/utils/auth'

/** OCR 配置状态 Response VO */
export interface SurveyOcrStatusRespVO {
  enabled: boolean // 是否已配置服务商
  client: string // 服务商
  clientName: string // 服务商名称
}

/** 问卷分页 Request VO */
export interface SurveyPageReqVO extends PageParam {
  viewType: number // 视图类型，参见 SurveyViewTypeEnum 枚举
  groupId?: number // 分组编号，0 表示未分组
  title?: string // 问卷标题，模糊匹配
  status?: number // 状态，参见 SurveyStatusEnum 枚举
  tag?: string // 标签
  createTime?: string[] // 创建时间
}

/** 问卷 Response VO */
export interface SurveyRespVO {
  id: number // 问卷编号
  code: string // 公开短码
  title: string // 问卷标题
  description: string // 问卷说明
  groupId: number | null // 分组编号，空表示未分组
  ownerId: number // 负责人用户编号
  ownerName: string // 负责人昵称
  status: number // 状态，参见 SurveyStatusEnum 枚举
  accessMode: number // 访问模式，参见 SurveyAccessModeEnum 枚举
  respondentScope: number | null // 内部投放范围，参见 SurveyRespondentScopeEnum 枚举；非内部员工模式为空
  perRespondentLimit: number | null // 每人限填次数，空表示不限
  startTime: Date | null // 收集开始时间
  endTime: Date | null // 收集截止时间
  maxAnswerCount: number // 回收总量上限，0 表示不限
  anonymous: boolean // 是否匿名
  anonymousLocked: boolean // 匿名开关是否已锁定
  version: number | null // 线上版本号，空表示未发布
  draftRevision?: number // 草稿修订号
  hasUnpublishedChange: boolean // 是否有未发布的修改
  tags: string[] // 标签
  answerCount: number // 有效答卷数
  viewCount: number // 浏览数
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
  permissionLevel: number // 当前用户的权限级别，参见 SurveyPermissionLevelEnum 枚举
}

/** 问卷状态计数 Response VO */
export interface SurveyStatusCountRespVO {
  total: number // 全部
  draft: number // 草稿
  collecting: number // 收集中
  paused: number // 已暂停
}

/** 问卷创建 Request VO */
export interface SurveyCreateReqVO {
  title: string // 问卷标题
  description?: string // 问卷说明
  groupId?: number // 分组编号
  anonymous?: boolean // 是否匿名
  tags?: string[] // 标签
  content?: SurveySchema // 问卷内容
}

/** 从模板创建问卷 Request VO */
export interface SurveyCreateFromTemplateReqVO {
  templateId: number // 模板编号
  title: string // 问卷标题
  groupId?: number // 分组编号
}

/** 问卷修改 Request VO */
export interface SurveyUpdateReqVO {
  id: number // 问卷编号
  title: string // 问卷标题
  description: string // 问卷说明
  groupId: number | null // 分组编号，空表示未分组
  anonymous: boolean // 是否匿名
  tags: string[] // 标签
  draftRevision?: number // 编辑所基于的草稿修订号，修改标题、说明或匿名时，与最新修订号不一致则拒绝保存
}

/** 问卷移动分组 Request VO */
export interface SurveyUpdateGroupReqVO {
  ids: number[] // 问卷编号数组
  groupId: number | null // 目标分组编号，空表示未分组
}

/** 问卷草稿 Response VO */
export interface SurveyDraftRespVO {
  id: number // 问卷编号
  code: string // 公开短码
  title: string // 问卷标题
  description: string // 问卷说明
  status: number // 状态，参见 SurveyStatusEnum 枚举
  anonymous: boolean // 是否匿名
  version: number | null // 线上版本号，空表示未发布
  draftRevision: number // 草稿修订号
  content: SurveySchema // 草稿内容
  updateTime: Date // 最近修改时间
  hasUnpublishedChange: boolean // 是否有未发布的修改
  permissionLevel: number // 当前用户的权限级别，参见 SurveyPermissionLevelEnum 枚举
}

/** 问卷草稿保存 Request VO */
export interface SurveyDraftSaveReqVO {
  id: number // 问卷编号
  title: string // 问卷标题
  description: string // 问卷说明
  content: SurveySchema // 草稿内容
  draftRevision: number // 编辑所基于的草稿修订号，与最新修订号不一致时拒绝保存
}

/** 问卷发布体检 Response VO */
export interface SurveyPublishCheckRespVO {
  code: string // 检查项编码
  message: string // 提示
  target: string // 定位目标，参见 SurveyCheckTargetEnum 枚举
  questionKey?: string // 题目标识
  ruleId?: string // 逻辑规则标识
}

/** 问卷转交负责人 Request VO */
export interface SurveyTransferOwnerReqVO {
  id: number // 问卷编号
  newOwnerId: number // 新负责人用户编号
  keepCollaborator: boolean // 是否保留原负责人为协作者
}

/** Excel 导入题目 Response VO */
export interface SurveyImportExcelQuestionsRespVO {
  questions: SurveyQuestion[] // 解析成功的题目
  errors: {
    row: number // 行号
    message: string // 失败原因
  }[] // 解析失败的行
}

/** AI 调整题目时，携带的现有题目 */
export interface SurveyAiGenerateQuestion {
  type: string // 题型，参见 SurveyQuestionTypeEnum 枚举
  title: string // 标题，纯文本
  description?: string // 说明，纯文本
  required?: boolean // 是否必答
  options?: string[] // 选项；矩阵单选、矩阵多选为列
  rows?: string[] // 矩阵行
  min?: number // 最小值
  max?: number // 最大值
}

/** AI 生成题目 Request VO */
export interface SurveyAiGenerateReqVO {
  id?: number // 问卷编号，新建问卷时为空
  prompt: string // 需求描述；传入现有题目时为调整要求
  scene?: string // 使用场景
  questionCount?: number // 题目数量，1 至 30
  currentQuestions?: SurveyAiGenerateQuestion[] // 现有题目，非空时在其基础上调整
}

/** AI 生成题目 Response VO */
export interface SurveyAiGenerateRespVO {
  questions: SurveyQuestion[] // 题目
}

/** AI 流式生成题目 Response VO */
export interface SurveyAiGenerateStreamRespVO {
  delta?: string // 本次新增的正文片段
  reasoning?: string // 本次新增的思考片段，模型不支持时为空
  finished: boolean // 是否已结束
  questions?: SurveyQuestion[] // 完整的题目，仅结束时返回
}

/** AI 生成公式的可引用题目 */
export interface SurveyAiFormulaReference {
  token: string // 引用标记，例如 {q_1}、{q_1.r_1}
  label: string // 题目、行、列的名称
  list: boolean // 是否为多行的列，只能放在聚合函数内
}

/** AI 生成公式 Request VO */
export interface SurveyAiFormulaReqVO {
  surveyId: number // 问卷编号
  prompt: string // 公式需求
  references: SurveyAiFormulaReference[] // 可引用的前置题目
}

/** AI 生成公式 Response VO */
export interface SurveyAiFormulaRespVO {
  expression: string // 公式
}

/** 问卷版本 Response VO */
export interface SurveyVersionRespVO {
  id: number // 版本编号
  version: number // 版本号
  title: string // 发布时的标题
  anonymous: boolean // 是否匿名
  creatorName: string // 发布人昵称
  createTime: Date // 发布时间
  current: boolean // 是否当前线上版本
  description?: string // 发布时的说明，仅详情返回
  content?: SurveySchema // 发布内容，仅详情返回
}

/** 收集设置 */
export interface SurveySettingCollectVO {
  hasPassword?: boolean // 是否已设置访问密码，仅响应返回
  password?: string // 访问密码，仅请求使用，缺省表示不修改，空串表示清除
  ipLimitPeriod: number | null // IP 限次周期，参见 SurveyIpLimitPeriodEnum 枚举；不限次时为空
  ipLimitCount: number | null // IP 限次次数，空表示不限次
  deviceLimitPeriod: number | null // 设备限次周期，参见 SurveyIpLimitPeriodEnum 枚举；不限次时为空
  deviceLimitCount: number | null // 设备限次次数，空表示不限次
  captchaEnabled: boolean // 是否开启滑块验证
  captchaAfterCount?: number | null // 同一 IP 提交达到该次数后才触发滑块验证，空表示每次提交都验证
  closedMessage?: string // 停止收集时的提示
  submitConfirmEnabled?: boolean // 是否开启提交前二次确认
  submitConfirmMessage?: string | null // 提交前确认提示语，纯文本，空表示使用默认提示语
  resultType: number // 结果页类型，参见 SurveyResultTypeEnum 枚举
  resultMessage?: string // 提交成功提示，支持富文本
  resultImageUrl?: string | null // 结果页配图地址，空表示没有配图
  redirectUrl?: string // 跳转地址
  redirectWithAnswerId?: boolean // 跳转时，是否携带答卷编号；匿名问卷始终关闭
  ownerMailEnabled: boolean // 是否邮件通知负责人
  notifyEmails?: string[] | null // 额外通知邮箱，空表示只通知负责人
  tempSaveEnabled: boolean // 是否允许云端暂存续填
  fillLastAnswer: boolean // 再次填写时，是否自动回填上次提交的答卷
  answerTimeLimit?: number | null // 答题限时，单位分钟，空表示不限时
  minAnswerDuration?: number | null // 最短答题时长，单位秒，空表示不限
  auditEnabled: boolean // 是否开启答卷审核
  checkInEnabled: boolean // 是否开启签到核销码，匿名问卷不支持
  switchScreenMonitorEnabled: boolean // 是否开启切屏监测
  maxSwitchScreenCount?: number | null // 切屏上限，达到后自动交卷；空表示只记录与提醒
  allowedWeekdays?: number[] | null // 每周可填的星期，1 至 7 对应周一至周日，空表示每天可填
  dailyStartTime?: string | null // 每日可填的开始时间，HH:mm 格式，空表示全天可填
  dailyEndTime?: string | null // 每日可填的结束时间，HH:mm 格式，空表示全天可填
  wechatOnly?: boolean // 是否仅允许在微信内填写，内部员工模式始终关闭
  wechatAuthEnabled?: boolean // 是否开启微信授权填报，开启时同时开启仅微信内填写
  wechatLimitPeriod?: number | null // 微信号限次周期，参见 SurveyIpLimitPeriodEnum 枚举；不限次时为空
  wechatLimitCount?: number | null // 微信号限次次数，空表示不限次
  wechatShareTitle?: string | null // 微信分享标题，空表示使用问卷标题
  wechatShareDesc?: string | null // 微信分享描述，空表示使用问卷说明
  wechatShareImage?: string | null // 微信分享图标地址，空表示使用默认图标
  wordPrintTemplateUrl?: string | null // Word 套打模板地址，空表示没有模板；保存时缺省表示不修改，空串表示移除
  wordPrintTemplateName?: string | null // Word 套打模板的文件名
}

/** Word 套打模板 Response VO */
export interface SurveyWordTemplateRespVO {
  url: string // 文件地址
  name: string // 文件名
}

/** 投放渠道 */
export interface SurveySettingChannelVO {
  code: string // 渠道码
  name: string // 渠道名称
  enabled: boolean // 是否启用，停用后渠道链接不能填写
  answerCount?: number | null // 有效答卷数，匿名问卷为空；只读，保存时不传
}

/** Webhook 订阅 */
export interface SurveySettingWebhookVO {
  id: string // 订阅编号
  name: string // 名称
  preset: number // 渠道预设，参见 SurveyWebhookPresetEnum 枚举
  enabled: boolean // 是否启用
  events: number[] // 订阅事件，参见 SurveyWebhookEventEnum 枚举
  method?: string // 请求方式，参见 SurveyWebhookMethodEnum 枚举；群机器人固定为 POST
  url: string // 推送地址
  secret?: string | null // 签名密钥，未设置时为空
}

/** 开放数据同步 API */
export interface SurveySettingSyncApiVO {
  enabled: boolean // 是否开启
  apiKey?: string | null // 密钥，尚未生成时为空
}

/** 公开统计报表 */
export interface SurveySettingReportShareVO {
  enabled: boolean // 是否开启
  password?: string | null // 访问密码，为空表示免密访问
}

/** 公开查询页 */
export interface SurveySettingShareQueryVO {
  queryCode: string // 查询码
  name: string // 名称
  enabled: boolean // 是否启用
  hasPassword?: boolean // 是否已设置查询密码
  startTime?: number // 开始时间，毫秒时间戳
  endTime?: number // 结束时间，毫秒时间戳
  conditionKeys: string[] // 条件题
  fields: Record<string, number> // 字段权限，参见 SurveyShareQueryFieldPermissionEnum 枚举
  allowUpdate: boolean // 是否允许自助修改；允许时须至少 2 道条件题或设置查询密码
}

/** 外部接口选项拉取 Request VO */
export type SurveyHttpOptionFetchReqVO = SurveyOptionHttp

/** 问卷设置 Response VO */
export interface SurveySettingRespVO {
  surveyId: number // 问卷编号
  accessMode: number // 访问模式，参见 SurveyAccessModeEnum 枚举
  respondentScope: number | null // 内部投放范围，参见 SurveyRespondentScopeEnum 枚举；非内部员工模式为空
  perRespondentLimit: number | null // 每人限填次数，空表示不限
  startTime: Date | null // 收集开始时间
  endTime: Date | null // 收集截止时间
  maxAnswerCount: number // 回收总量上限，0 表示不限
  anonymous: boolean // 是否匿名
  collect: SurveySettingCollectVO // 收集设置
  channels: SurveySettingChannelVO[] // 投放渠道
  webhooks: SurveySettingWebhookVO[] | null // Webhook 订阅，只读权限时为空
  shareQueries: SurveySettingShareQueryVO[] | null // 公开查询页，只读权限时为空
  syncApi?: SurveySettingSyncApiVO | null // 开放数据同步 API，只读权限时为空
  reportShare?: SurveySettingReportShareVO | null // 公开统计报表，只读权限时为空
  evaluation: SurveyEvaluationConfig | null // 测评设置
  permissionLevel: number // 当前用户的权限级别，参见 SurveyPermissionLevelEnum 枚举
  wechatMpConfigured?: boolean | null // 当前租户是否已配置微信公众号
}

/** 收集设置修改 Request VO */
export interface SurveySettingUpdateCollectReqVO {
  surveyId: number // 问卷编号
  accessMode: number // 访问模式，参见 SurveyAccessModeEnum 枚举
  respondentScope: number | null // 内部投放范围，参见 SurveyRespondentScopeEnum 枚举；非内部员工模式为空
  perRespondentLimit: number | null // 每人限填次数，空表示不限
  startTime: Date | null // 收集开始时间
  endTime: Date | null // 收集截止时间
  maxAnswerCount: number // 回收总量上限，0 表示不限
  collect: SurveySettingCollectVO // 收集设置
}

/** 测评设置修改 Request VO */
export interface SurveySettingUpdateEvaluationReqVO {
  surveyId: number // 问卷编号
  evaluation: SurveyEvaluationConfig // 测评设置
}

/** 渠道设置修改 Request VO */
export interface SurveySettingUpdateChannelsReqVO {
  surveyId: number // 问卷编号
  channels: SurveySettingChannelVO[] // 投放渠道，整体覆盖，空数组表示清空
}

/** Webhook 订阅保存项 */
export interface SurveySettingWebhookSaveVO {
  id?: string // 订阅编号，新增时缺省
  name: string // 名称
  preset: number // 渠道预设，参见 SurveyWebhookPresetEnum 枚举
  enabled: boolean // 是否启用
  events: number[] // 订阅事件，参见 SurveyWebhookEventEnum 枚举
  method?: string // 请求方式，参见 SurveyWebhookMethodEnum 枚举；缺省表示 POST
  url: string // 推送地址
  secret?: string // 签名密钥；通用 JSON 由系统生成，钉钉、飞书为空时不加签
  resetSecret?: boolean // 是否重新生成密钥，仅通用 JSON 使用
}

/** Webhook 设置修改 Request VO */
export interface SurveySettingUpdateWebhooksReqVO {
  surveyId: number // 问卷编号
  webhooks: SurveySettingWebhookSaveVO[] // Webhook 订阅
}

/** 开放数据同步 API 设置修改 Request VO */
export interface SurveySettingUpdateSyncApiReqVO {
  surveyId: number // 问卷编号
  enabled: boolean // 是否开启，首次开启时自动生成密钥
  resetApiKey?: boolean // 是否重新生成密钥
}

/** 公开统计报表设置修改 Request VO */
export interface SurveySettingUpdateReportShareReqVO {
  surveyId: number // 问卷编号
  enabled: boolean // 是否开启
  password?: string // 访问密码，空串表示免密访问
}

/** 公开查询页保存项 */
export interface SurveySettingShareQuerySaveVO {
  queryCode?: string // 查询码，新增时缺省
  name: string // 名称
  enabled: boolean // 是否启用
  password?: string // 查询密码，缺省表示不修改，空串表示清除
  startTime?: number // 开始时间，毫秒时间戳
  endTime?: number // 结束时间，毫秒时间戳
  conditionKeys: string[] // 条件题
  fields: Record<string, number> // 字段权限，参见 SurveyShareQueryFieldPermissionEnum 枚举
  allowUpdate: boolean // 是否允许自助修改；允许时须至少 2 道条件题或设置查询密码
}

/** 公开查询设置修改 Request VO */
export interface SurveySettingUpdateShareQueriesReqVO {
  surveyId: number // 问卷编号
  shareQueries: SurveySettingShareQuerySaveVO[] // 公开查询页
}

/** 查询问卷分页 */
export const getSurveyPage = async (params: SurveyPageReqVO) => {
  return await request.get<PageResult<SurveyRespVO>>({
    url: '/survey/survey/page',
    params
  })
}

/** 查询问卷状态计数 */
export const getSurveyStatusCount = async (params: SurveyPageReqVO) => {
  return await request.get<SurveyStatusCountRespVO>({
    url: '/survey/survey/get-status-count',
    params
  })
}

/** 查询问卷 */
export const getSurvey = async (id: number) => {
  return await request.get<SurveyRespVO>({ url: '/survey/survey/get?id=' + id })
}

/** 新增问卷 */
export const createSurvey = async (data: SurveyCreateReqVO) => {
  return await request.post<number>({ url: '/survey/survey/create', data })
}

/** 从模板新增问卷 */
export const createSurveyFromTemplate = async (data: SurveyCreateFromTemplateReqVO) => {
  return await request.post<number>({ url: '/survey/survey/create-from-template', data })
}

/** 更新问卷 */
export const updateSurvey = async (data: SurveyUpdateReqVO) => {
  return await request.put<boolean>({ url: '/survey/survey/update', data })
}

/** 更新问卷分组 */
export const updateSurveyGroup = async (data: SurveyUpdateGroupReqVO) => {
  return await request.put<boolean>({ url: '/survey/survey/update-group', data })
}

/** 复制问卷 */
export const copySurvey = async (id: number) => {
  return await request.post<number>({ url: '/survey/survey/copy?id=' + id })
}

/** 暂停问卷收集 */
export const pauseSurvey = async (id: number) => {
  return await request.put<boolean>({ url: '/survey/survey/pause?id=' + id })
}

/** 恢复问卷收集 */
export const resumeSurvey = async (id: number) => {
  return await request.put<boolean>({ url: '/survey/survey/resume?id=' + id })
}

/** 删除问卷，移入回收站 */
export const deleteSurvey = async (id: number) => {
  return await request.delete<boolean>({ url: '/survey/survey/delete?id=' + id })
}

/** 从回收站恢复问卷 */
export const restoreSurvey = async (id: number) => {
  return await request.put<boolean>({ url: '/survey/survey/restore?id=' + id })
}

/** 从回收站批量恢复问卷 */
export const restoreSurveyList = async (ids: number[]) => {
  return await request.put<boolean>({
    url: '/survey/survey/restore-list',
    params: { ids: ids.join(',') }
  })
}

/** 彻底删除问卷 */
export const purgeSurvey = async (id: number, title: string) => {
  return await request.delete<boolean>({ url: '/survey/survey/purge', params: { id, title } })
}

/** 查询问卷草稿 */
export const getSurveyDraft = async (id: number) => {
  return await request.get<SurveyDraftRespVO>({ url: '/survey/survey/get-draft?id=' + id })
}

/** 保存问卷草稿，返回最新的草稿修订号；错误由调用方提示 */
export const saveSurveyDraft = async (data: SurveyDraftSaveReqVO) => {
  return await request.put<number>({ url: '/survey/survey/save-draft', data, silent: true })
}

/** 查询字典选项列表，只含启用的字典项；signal 用于切换字典后丢弃进行中的请求 */
export const getSurveyDictOptionList = async (dictType: string, signal?: AbortSignal) => {
  return await request.get<SurveyOption[]>({
    url: '/survey/survey/dict-options',
    params: { dictType },
    signal,
    silentCancel: true
  })
}

/** 测试拉取外部接口选项，由后端代理请求；signal 用于切换题目后丢弃进行中的请求 */
export const fetchSurveyHttpOptionList = async (
  data: SurveyHttpOptionFetchReqVO,
  signal?: AbortSignal
) => {
  return await request.post<SurveyOption[]>({
    url: '/survey/survey/fetch-http-options',
    data,
    signal,
    silentCancel: true
  })
}

/** 生成草稿预览码 */
export const createSurveyPreviewCode = async (id: number) => {
  return await request.post<string>({ url: '/survey/survey/create-preview-code?id=' + id })
}

/** 发布前体检；signal 用于丢弃过期的检查，取消不弹出错误提示 */
export const publishCheckSurvey = async (id: number, signal?: AbortSignal) => {
  return await request.post<SurveyPublishCheckRespVO[]>({
    url: '/survey/survey/publish-check?id=' + id,
    signal,
    silentCancel: true
  })
}

/** 发布问卷，返回新的线上版本号；错误由调用方提示 */
export const publishSurvey = async (id: number, draftRevision?: number) => {
  return await request.post<number>({
    url: '/survey/survey/publish',
    params: { id, draftRevision },
    silent: true
  })
}

/** 导出问卷 JSON */
export const exportSurveyJson = async (id: number) => {
  return await request.download<Blob>({ url: '/survey/survey/export-json?id=' + id })
}

/** 导入问卷 JSON */
export const importSurveyJson = async (file: File, groupId?: number) => {
  const data = new FormData()
  data.append('file', file)
  if (groupId !== undefined) {
    data.append('groupId', String(groupId))
  }
  const res = await request.upload<IResponse<number>>({ url: '/survey/survey/import-json', data })
  return res.data
}

/** 转交问卷负责人 */
export const transferSurveyOwner = async (data: SurveyTransferOwnerReqVO) => {
  return await request.post<boolean>({ url: '/survey/survey/transfer-owner', data })
}

/** 下载题目导入模板 */
export const getSurveyImportTemplate = async () => {
  return await request.download<Blob>({ url: '/survey/survey/get-import-template' })
}

/** 解析 Excel 题目，只返回解析结果，不写入草稿；signal 用于关闭弹窗时丢弃进行中的请求 */
export const importSurveyExcelQuestions = async (id: number, file: File, signal?: AbortSignal) => {
  const data = new FormData()
  data.append('id', String(id))
  data.append('file', file)
  const res = await request.upload<IResponse<SurveyImportExcelQuestionsRespVO>>({
    url: '/survey/survey/import-excel-questions',
    data,
    signal,
    silentCancel: true
  })
  return res.data
}

/** AI 生成题目，只返回结果，不保存；signal 用于关闭弹窗时丢弃进行中的请求 */
export const aiGenerateSurvey = async (data: SurveyAiGenerateReqVO, signal?: AbortSignal) => {
  return await request.post<SurveyAiGenerateRespVO>({
    url: '/survey/survey/ai-generate',
    data,
    timeout: 130_000,
    signal,
    silentCancel: true
  })
}

/** AI 流式生成题目，只返回结果，不保存；signal 用于停止生成，停止后正常结束，不抛出异常 */
export const aiGenerateSurveyStream = async (
  data: SurveyAiGenerateReqVO,
  signal: AbortSignal,
  onMessage: (data: SurveyAiGenerateStreamRespVO) => void
) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getAccessToken()}`
  }
  if (import.meta.env.VITE_APP_TENANT_ENABLE === 'true') {
    const tenantId = getTenantId()
    if (tenantId) {
      headers['tenant-id'] = String(tenantId)
    }
    const visitTenantId = getVisitTenantId()
    if (visitTenantId) {
      headers['visit-tenant-id'] = String(visitTenantId)
    }
  }
  let finished = false
  await fetchEventSource(`${config.base_url}/survey/survey/ai-generate-stream`, {
    method: 'post',
    headers,
    body: JSON.stringify(data),
    signal,
    openWhenHidden: true,
    onopen: async (response) => {
      const contentType = response.headers.get('content-type') ?? ''
      if (response.ok && contentType.toLowerCase().startsWith(EventStreamContentType)) {
        return
      }
      // 权限、参数等错误在开始生成前返回，此时为 JSON
      const result = contentType.includes('json') ? await response.json() : undefined
      throw new Error(result?.msg || `AI 生成失败（HTTP ${response.status}），请稍后重试`)
    },
    onmessage: (event) => {
      if (!event.data) {
        return
      }
      const result = JSON.parse(event.data)
      if (result.code !== 0) {
        throw new Error(result.msg)
      }
      finished = result.data.finished
      onMessage(result.data)
    },
    onerror: (error) => {
      // 抛出后不再自动重连，避免重复生成；网络错误为英文，需要转换
      throw error instanceof TypeError ? new Error('后端接口连接异常') : error
    }
  })
  if (!finished && !signal.aborted) {
    throw new Error('AI 生成中断，请稍后重试')
  }
}

/** AI 生成公式，只返回结果，不保存；signal 用于关闭弹窗时丢弃进行中的请求 */
export const aiGenerateFormula = async (data: SurveyAiFormulaReqVO, signal?: AbortSignal) => {
  return await request.post<SurveyAiFormulaRespVO>({
    url: '/survey/survey/ai-generate-formula',
    data,
    timeout: 130_000,
    signal,
    silentCancel: true
  })
}

/** 查询问卷版本列表 */
export const getSurveyVersionList = async (surveyId: number) => {
  return await request.get<SurveyVersionRespVO[]>({
    url: '/survey/version/list',
    params: { surveyId }
  })
}

/** 查询问卷版本 */
export const getSurveyVersion = async (surveyId: number, version: number) => {
  return await request.get<SurveyVersionRespVO | null>({
    url: '/survey/version/get',
    params: { surveyId, version }
  })
}

/** 恢复版本为草稿，返回最新的草稿修订号；错误由调用方提示 */
export const restoreSurveyVersionDraft = async (
  surveyId: number,
  version: number,
  draftRevision?: number
) => {
  return await request.put<number>({
    url: '/survey/version/restore-draft',
    params: { surveyId, version, draftRevision },
    silent: true
  })
}

/** 查询问卷设置 */
export const getSurveySetting = async (id: number) => {
  return await request.get<SurveySettingRespVO>({ url: '/survey/survey/get-setting?id=' + id })
}

/** 更新收集设置 */
export const updateSurveyCollectSetting = async (data: SurveySettingUpdateCollectReqVO) => {
  return await request.put<boolean>({ url: '/survey/survey/update-collect', data })
}

/** 上传 Word 套打模板，上传后立即生效 */
export const uploadSurveyWordTemplate = async (surveyId: number, file: File) => {
  const data = new FormData()
  data.append('surveyId', String(surveyId))
  data.append('file', file)
  return await request.post<SurveyWordTemplateRespVO>({
    url: '/survey/survey/upload-word-template',
    data,
    headersType: 'multipart/form-data',
    timeout: 120000
  })
}

/** 下载 Word 套打示例模板 */
export const getSurveyWordPrintSample = async (surveyId: number) => {
  return await request.download<Blob>({
    url: '/survey/survey/word-print-sample',
    params: { surveyId }
  })
}

/** 更新测评设置 */
export const updateSurveyEvaluationSetting = async (data: SurveySettingUpdateEvaluationReqVO) => {
  return await request.put<boolean>({ url: '/survey/survey/update-evaluation', data })
}

/** 更新渠道设置 */
export const updateSurveyChannelsSetting = async (data: SurveySettingUpdateChannelsReqVO) => {
  return await request.put<boolean>({ url: '/survey/survey/update-channels', data })
}

/** 更新 Webhook 设置 */
export const updateSurveyWebhooksSetting = async (data: SurveySettingUpdateWebhooksReqVO) => {
  return await request.put<boolean>({ url: '/survey/survey/update-webhooks', data })
}

/** 更新开放数据同步 API 设置 */
export const updateSurveySyncApiSetting = async (data: SurveySettingUpdateSyncApiReqVO) => {
  return await request.put<boolean>({ url: '/survey/survey/update-sync-api', data })
}

/** 更新公开统计报表设置 */
export const updateSurveyReportShareSetting = async (data: SurveySettingUpdateReportShareReqVO) => {
  return await request.put<boolean>({ url: '/survey/survey/update-report-share', data })
}

/** 更新公开查询设置 */
export const updateSurveyShareQueriesSetting = async (
  data: SurveySettingUpdateShareQueriesReqVO
) => {
  return await request.put<boolean>({ url: '/survey/survey/update-share-queries', data })
}

/** 获取 OCR 配置状态 */
export const getSurveyOcrStatus = async () => {
  return await request.get<SurveyOcrStatusRespVO>({ url: '/survey/survey/ocr-status' })
}
