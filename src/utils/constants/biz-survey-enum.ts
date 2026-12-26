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

/** 问卷题型 */
export const SurveyQuestionTypeEnum = {
  INPUT_TEXT: 'input_text', // 单行文本
  INPUT_TEXTAREA: 'input_textarea', // 多行文本
  INPUT_NUMBER: 'input_number', // 数字
  INPUT_MOBILE: 'input_mobile', // 手机号
  INPUT_EMAIL: 'input_email', // 邮箱
  INPUT_ID_CARD: 'input_id_card', // 身份证
  MULTI_BLANK: 'multi_blank', // 多项填空
  HORZ_BLANK: 'horz_blank', // 横向填空
  RADIO: 'radio', // 单选
  CHECKBOX: 'checkbox', // 多选
  IMAGE_RADIO: 'image_radio', // 图片单选
  IMAGE_CHECKBOX: 'image_checkbox', // 图片多选
  BOOLEAN: 'boolean', // 判断
  SELECT_RADIO: 'select_radio', // 下拉单选
  SELECT_CHECKBOX: 'select_checkbox', // 下拉多选
  CASCADER: 'cascader', // 级联
  ADDRESS: 'address', // 省市区
  RATE: 'rate', // 星级评分
  SCALE: 'scale', // 量表
  NPS: 'nps', // NPS
  SLIDER: 'slider', // 滑块
  SORT: 'sort', // 排序
  PROPORTION: 'proportion', // 比重
  DATE: 'date', // 日期
  TIME: 'time', // 时间
  DATE_RANGE: 'date_range', // 日期区间
  MATRIX_RADIO: 'matrix_radio', // 矩阵单选
  MATRIX_CHECKBOX: 'matrix_checkbox', // 矩阵多选
  MATRIX_SCALE: 'matrix_scale', // 矩阵量表
  MATRIX_RATE: 'matrix_rate', // 矩阵评分
  MATRIX_SLIDER: 'matrix_slider', // 矩阵滑块
  MATRIX_INPUT: 'matrix_input', // 矩阵填空
  MATRIX_NUMBER: 'matrix_number', // 矩阵数值
  MATRIX_SELECT: 'matrix_select', // 矩阵下拉
  MATRIX_MIXED: 'matrix_mixed', // 矩阵组合
  MATRIX_AUTO: 'matrix_auto', // 自增矩阵
  SUBFORM: 'subform', // 子表单
  BOOKING: 'booking', // 预约时段
  FORMULA: 'formula', // 公式
  UPLOAD: 'upload', // 文件上传
  SIGNATURE: 'signature', // 手写签名
  LOCATION: 'location', // 地理定位
  DESCRIPTION: 'description', // 图文说明
  PAGE_BREAK: 'page_break' // 分页符
} as const

/** 问卷统计系统键（仅交叉分析轴） */
export const SurveySystemKeyEnum = {
  CHANNEL: '$channel', // 渠道
  DEPT: '$dept', // 部门
  LEVEL: '$level' // 测评等级
} as const

/** 问卷结果页类型 */
export const SurveyResultTypeEnum = {
  THANKS: 'THANKS', // 感谢语
  REDIRECT: 'REDIRECT', // 跳转链接
  VOTE: 'VOTE', // 投票结果
  EVALUATION: 'EVALUATION' // 测评结果
} as const

/** 问卷公开页需要单独处理的错误码 */
export const SurveyPublicErrorCodeEnum = {
  QUOTA_FULL: 1061006004, // 名额已满
  BOOKING_SLOT_EXPIRED: 1061006008, // 预约时段已截止
  NOT_OPEN: 1061013001, // 当前不可填写
  PASSWORD_ERROR: 1061013002, // 访问密码错误
  PASSWORD_CHANGED: 1061013003, // 访问密码已变更
  IDENTITY_INVALID: 1061013004, // 身份核对失败
  VERSION_OUTDATED: 1061013005, // 问卷已发布新版本
  RESPONSE_TOTAL_FULL: 1061013011, // 回收总量已满
  QUERY_PASSWORD_ERROR: 1061014001, // 查询密码错误
  QUERY_RECEIPT_INVALID: 1061014003, // 回执码错误
  QUERY_REVISION_CONFLICT: 1061014005 // 答卷已被修改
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
