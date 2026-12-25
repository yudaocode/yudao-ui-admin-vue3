/** 问卷列表视图类型 */
export const SurveyProjectViewTypeEnum = {
  CREATED: 1, // 我创建的
  COLLABORATED: 2, // 协作给我的
  ALL: 3, // 全部
  RECYCLE: 4 // 回收站
} as const

/** 问卷状态 */
export const SurveyProjectStatusEnum = {
  DRAFT: 0, // 草稿
  COLLECTING: 1, // 收集中
  PAUSED: 2, // 已暂停
  PURGING: 9 // 清除中
} as const

/** 问卷访问模式 */
export const SurveyAccessModeEnum = {
  PUBLIC: 1, // 公开
  PASSWORD: 2, // 密码访问
  SMS: 3, // 短信验证
  WHITELIST: 4, // 外部白名单
  INTERNAL: 5 // 内部员工
} as const

/** 问卷内部投放范围 */
export const SurveyTargetScopeEnum = {
  NONE: 0, // 不适用
  ALL: 1, // 全员可填
  SPECIFIED: 2 // 指定员工
} as const

/** 问卷结果页类型 */
export const SurveyResultTypeEnum = {
  THANKS: 'THANKS', // 感谢语
  REDIRECT: 'REDIRECT', // 跳转链接
  VOTE: 'VOTE', // 投票结果
  EVALUATION: 'EVALUATION' // 测评结果
} as const

/** 问卷模板类型 */
export const SurveyTemplateTypeEnum = {
  SURVEY: 1, // 问卷模板
  THEME: 2, // 主题皮肤
  QUESTION: 3 // 常用题组
} as const

/** 问卷名额类型 */
export const SurveySlotTypeEnum = {
  OPTION: 1, // 选项
  MATRIX: 2, // 矩阵单元格
  BOOKING: 3 // 预约时段
} as const

/** 问卷名额满额策略 */
export const SurveyQuotaFullStrategyEnum = {
  DISABLE_OPTION: 1, // 禁选该项
  STOP_COLLECT: 2 // 提示停收
} as const

/** 问卷填报对象类型 */
export const SurveyTargetTypeEnum = {
  INTERNAL: 1, // 内部员工
  EXTERNAL: 2 // 外部白名单
} as const

/** 问卷填报对象来源 */
export const SurveyTargetSourceEnum = {
  ASSIGNED: 1, // 管理员指定
  AUTO: 2 // 自动登记
} as const

/** 问卷外部凭证类型 */
export const SurveyExtKeyTypeEnum = {
  MOBILE: 1, // 手机号
  JOB_NUMBER: 2, // 工号
  CODE: 3 // 凭证码
} as const

/** 答卷状态 */
export const SurveyResponseStatusEnum = {
  VALID: 1, // 有效
  INVALID: 2, // 作废
  SCREENED: 3 // 甄别淘汰
} as const

/** 答卷质量标记 */
export const SurveyQualityFlagEnum = {
  TOO_FAST: 'TOO_FAST', // 作答过快
  STRAIGHT_LINE: 'STRAIGHT_LINE', // 矩阵直线作答
  ATTENTION_FAIL: 'ATTENTION_FAIL' // 注意力题未通过
} as const

/** 问卷 Webhook 渠道预设 */
export const SurveyWebhookPresetEnum = {
  GENERIC: 'GENERIC', // 通用 JSON
  WECOM: 'WECOM', // 企业微信机器人
  DINGTALK: 'DINGTALK', // 钉钉机器人
  FEISHU: 'FEISHU' // 飞书机器人
} as const

/** 问卷 Webhook 事件 */
export const SurveyWebhookEventEnum = {
  RESPONSE_SUBMIT: 'RESPONSE_SUBMIT', // 答卷提交
  RESPONSE_STATUS_CHANGE: 'RESPONSE_STATUS_CHANGE' // 答卷状态变更
} as const

/** 问卷 Webhook 投递状态 */
export const SurveyWebhookLogStatusEnum = {
  PENDING: 0, // 待发送
  SENDING: 10, // 发送中
  SUCCESS: 20, // 成功
  FAILED: 30 // 失败
} as const
