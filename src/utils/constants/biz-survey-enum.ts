/** 问卷列表视图类型 */
export const SurveyViewTypeEnum = {
  CREATED: 1, // 我创建的
  COLLABORATED: 2, // 协作给我的
  ALL: 3, // 全部
  RECYCLE: 4 // 回收站
} as const

/** 问卷状态 */
export const SurveyStatusEnum = {
  DRAFT: 0, // 草稿
  COLLECTING: 1, // 收集中
  PAUSED: 2, // 已暂停
  RECYCLED: 3 // 回收站
} as const

/** 问卷访问模式 */
export const SurveyAccessModeEnum = {
  PUBLIC: 0, // 公开
  PRIVATE: 1, // 内部员工
  PASSWORD: 2, // 密码访问
  WHITELIST: 3 // 外部白名单
} as const

/** 问卷内部投放范围 */
export const SurveyRespondentScopeEnum = {
  ALL: 1, // 全员可填
  SPECIFIED: 2 // 指定员工
} as const

/** 问卷 IP、设备限次周期 */
export const SurveyIpLimitPeriodEnum = {
  TOTAL: 0, // 总共
  MINUTE: 1, // 每分钟
  HOUR: 2, // 每小时
  DAY: 3, // 每天
  WEEK: 4, // 每周
  MONTH: 5, // 每月
  QUARTER: 6, // 每季
  YEAR: 7 // 每年
} as const

export const SurveyLimitPeriodOptions = [
  { label: '总共', value: SurveyIpLimitPeriodEnum.TOTAL },
  { label: '每分钟', value: SurveyIpLimitPeriodEnum.MINUTE },
  { label: '每小时', value: SurveyIpLimitPeriodEnum.HOUR },
  { label: '每天', value: SurveyIpLimitPeriodEnum.DAY },
  { label: '每周', value: SurveyIpLimitPeriodEnum.WEEK },
  { label: '每月', value: SurveyIpLimitPeriodEnum.MONTH },
  { label: '每季', value: SurveyIpLimitPeriodEnum.QUARTER },
  { label: '每年', value: SurveyIpLimitPeriodEnum.YEAR }
] // 问卷 IP、设备限次周期选项

export const SurveyCaptchaTriggerOptions = [
  { label: '每次提交验证', value: false },
  { label: '同一 IP 重复作答时触发', value: true }
] // 问卷滑块验证触发条件选项

/** 问卷权限级别 */
export const SurveyPermissionLevelEnum = {
  OWNER: 1, // 负责人
  READ: 2, // 只读
  WRITE: 3 // 读写
} as const

/** 问卷题型 */
export const SurveyQuestionTypeEnum = {
  INPUT_TEXT: 'input_text', // 单行文本
  INPUT_TEXTAREA: 'input_textarea', // 多行文本
  INPUT_NUMBER: 'input_number', // 数字
  INPUT_MOBILE: 'input_mobile', // 手机号
  INPUT_EMAIL: 'input_email', // 邮箱
  INPUT_ID_CARD: 'input_id_card', // 身份证
  COLOR: 'color', // 颜色选择
  MULTI_BLANK: 'multi_blank', // 多项填空
  HORZ_BLANK: 'horz_blank', // 横向填空
  RADIO: 'radio', // 单选
  CHECKBOX: 'checkbox', // 多选
  IMAGE_RADIO: 'image_radio', // 图片单选
  IMAGE_CHECKBOX: 'image_checkbox', // 图片多选
  IMAGE_HOTSPOT: 'image_hotspot', // 图片热点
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
  USER_SELECT: 'user_select', // 成员选择
  DEPT_SELECT: 'dept_select', // 部门选择
  RANDOM_NUMBER: 'random_number', // 随机编号
  DESCRIPTION: 'description', // 图文说明
  CAROUSEL: 'carousel', // 图片轮播
  PAGE_BREAK: 'page_break' // 分页符
} as const

/** 问卷选择题的选项来源 */
export const SurveyOptionSourceEnum = {
  STATIC: 'static', // 静态选项
  DICT: 'dict', // 系统字典
  HTTP: 'http' // 外部接口
} as const

export const SurveyOptionSourceOptions = [
  { label: '静态选项', value: SurveyOptionSourceEnum.STATIC },
  { label: '系统字典', value: SurveyOptionSourceEnum.DICT },
  { label: '外部接口', value: SurveyOptionSourceEnum.HTTP }
] // 问卷选择题的选项来源选项

export const SurveyCascaderSourceOptions = [
  { label: '自定义', value: SurveyOptionSourceEnum.STATIC },
  { label: '外部接口', value: SurveyOptionSourceEnum.HTTP }
] // 问卷级联题的选项来源选项，系统字典没有层级，不支持

/** 问卷日期题的填写粒度 */
export const SurveyDateGranularityEnum = {
  YEAR: 'year', // 年
  MONTH: 'month', // 年月
  DATE: 'date', // 年月日
  DATETIME: 'datetime' // 年月日时分秒
} as const

export const SurveyDateGranularityOptions = [
  { label: '年', value: SurveyDateGranularityEnum.YEAR, format: 'YYYY' },
  { label: '年月', value: SurveyDateGranularityEnum.MONTH, format: 'YYYY-MM' },
  { label: '年月日', value: SurveyDateGranularityEnum.DATE, format: 'YYYY-MM-DD' },
  {
    label: '年月日时分秒',
    value: SurveyDateGranularityEnum.DATETIME,
    format: 'YYYY-MM-DD HH:mm:ss'
  }
] // 问卷日期题的填写粒度选项，format 为答案的日期格式

/** 问卷选项补充内容的格式 */
export const SurveyTextFormatEnum = {
  MOBILE: 'mobile', // 手机号
  EMAIL: 'email', // 邮箱
  NUMBER: 'number', // 数字
  ID_CARD: 'id_card', // 身份证号
  URL: 'url' // 网址
} as const

export const SurveyTextFormatOptions = [
  { label: '手机号', value: SurveyTextFormatEnum.MOBILE },
  { label: '邮箱', value: SurveyTextFormatEnum.EMAIL },
  { label: '数字', value: SurveyTextFormatEnum.NUMBER },
  { label: '身份证号', value: SurveyTextFormatEnum.ID_CARD },
  { label: '网址', value: SurveyTextFormatEnum.URL }
] // 问卷选项补充内容、填空项的格式选项

export const SurveyTextPatternOptions = [
  { label: '仅中文', value: '^[\\u4e00-\\u9fa5]+$', message: '只能填写中文' },
  { label: '英文与数字', value: '^[A-Za-z0-9]+$', message: '只能填写英文字母与数字' },
  { label: '邮政编码', value: '^\\d{6}$', message: '请填写 6 位邮政编码' },
  {
    label: '中国车牌号',
    value:
      '^[京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼][A-HJ-NP-Z](?:[A-HJ-NP-Z0-9]{4}[A-HJ-NP-Z0-9挂学警港澳]|[DF][A-HJ-NP-Z0-9]\\d{4}|\\d{5}[DF])$',
    message: '请填写正确的车牌号，例如 沪A12345'
  },
  { label: '银行卡号', value: '^\\d{12,19}$', message: '请填写 12 到 19 位银行卡号' }
] // 问卷文本题的预设正则选项，message 为不匹配时的提示

/** 问卷随机编号的生成规则 */
export const SurveyRandomNumberRuleEnum = {
  DATE_RANDOM: 'date_random', // 日期 + 随机数字
  RANDOM_DIGITS: 'random_digits', // 随机数字
  RANDOM_ALNUM: 'random_alnum' // 随机字母数字
} as const

export const SurveyRandomNumberRuleOptions = [
  { label: '日期 + 数字', value: SurveyRandomNumberRuleEnum.DATE_RANDOM },
  { label: '纯数字', value: SurveyRandomNumberRuleEnum.RANDOM_DIGITS },
  { label: '字母 + 数字', value: SurveyRandomNumberRuleEnum.RANDOM_ALNUM }
] // 问卷随机编号的生成规则选项

/** 问卷矩阵单元格类型 */
export const SurveyCellTypeEnum = {
  TEXT: 'text', // 文本
  NUMBER: 'number', // 数字
  SELECT: 'select', // 下拉
  RADIO: 'radio', // 单选
  CHECKBOX: 'checkbox', // 多选
  DATE: 'date' // 日期
} as const

/** 问卷逻辑动作 */
export const SurveyLogicActionEnum = {
  SHOW: 'show', // 显示题目
  JUMP: 'jump', // 跳转
  FINISH_VALID: 'finish_valid', // 提前结束，答卷有效
  FINISH_SCREEN: 'finish_screen', // 甄别淘汰
  SHOW_OPTIONS: 'show_options', // 选项关联
  SET_VALUE: 'set_value' // 自动勾选、赋值
} as const

/** 问卷逻辑操作符 */
export const SurveyLogicOperatorEnum = {
  ANSWERED: 'answered', // 已答
  NOT_ANSWERED: 'not_answered', // 未答
  EQ: 'eq', // 等于
  NE: 'ne', // 不等于
  IN: 'in', // 属于
  NOT_IN: 'not_in', // 不属于
  CONTAINS: 'contains', // 包含
  NOT_CONTAINS: 'not_contains', // 不包含
  GT: 'gt', // 大于
  GTE: 'gte', // 大于等于
  LT: 'lt', // 小于
  LTE: 'lte', // 小于等于
  BETWEEN: 'between' // 介于
} as const

/** 问卷逻辑的条件关系 */
export const SurveyLogicMatchEnum = {
  ALL: 'all', // 满足全部条件
  ANY: 'any' // 满足任意一个条件
} as const

/** 问卷选项关联的取值方式 */
export const SurveyLogicModeEnum = {
  SELECTED: 'selected', // 源题已选的项
  UNSELECTED: 'unselected' // 源题未选的项
} as const

/** 问卷选项关联的作用对象 */
export const SurveyLogicApplyToEnum = {
  OPTIONS: 'options', // 选项
  MATRIX_ROWS: 'matrix_rows' // 矩阵行
} as const

/** 问卷分页模式 */
export const SurveyPaginationModeEnum = {
  SINGLE: 'single', // 不分页
  PAGE: 'page', // 按分页符
  ONE_BY_ONE: 'one_by_one' // 一题一页
} as const

/** 问卷背景图铺放方式 */
export const SurveyBackgroundModeEnum = {
  COVER: 'cover', // 铺满
  REPEAT: 'repeat', // 平铺
  FIXED: 'fixed' // 固定
} as const

/** 问卷 LOGO 位置 */
export const SurveyLogoPositionEnum = {
  HEADER_LEFT: 'header-left', // 页眉左侧
  HEADER_CENTER: 'header-center', // 页眉居中
  HEADER_RIGHT: 'header-right', // 页眉右侧
  TITLE_TOP: 'title-top', // 标题上方
  FOOTER: 'footer' // 页脚
} as const

/** 问卷计分方式 */
export const SurveyEvaluationModeEnum = {
  OPTION_SUM: 'OPTION_SUM', // 选项分值
  ALL_CORRECT: 'ALL_CORRECT', // 全对得分
  MATRIX_ROW: 'MATRIX_ROW', // 矩阵逐行
  NUMBER_VALUE: 'NUMBER_VALUE' // 数值换算
} as const

/** 问卷检查项的定位目标 */
export const SurveyCheckTargetEnum = {
  QUESTION: 'question', // 题目
  LOGIC: 'logic', // 逻辑规则
  EVALUATION: 'evaluation', // 测评计分
  SETTING: 'setting', // 收集设置
  BOOKING: 'booking', // 预约时段
  RESPONDENT: 'respondent', // 填报对象
  QUERY: 'query', // 公开查询
  SURVEY: 'survey' // 问卷标题与说明
} as const

/** 公开填报链接的查询参数 */
export const SurveyShareParamEnum = {
  CHANNEL: 'ch', // 渠道码，与后端邮件邀请链接一致
  LEGACY_CHANNEL: 'c', // 旧链接的渠道码，只解析不生成
  CREDENTIAL: 'k', // 专属凭证码
  EXT: 'ext', // 外部参数
  LANG: 'lang' // 问卷语言，例如 en-US
} as const

/** 问卷统计系统键（仅交叉分析轴） */
export const SurveySystemKeyEnum = {
  CHANNEL: '$channel', // 渠道
  DEPT: '$dept', // 部门
  LEVEL: '$level' // 测评等级
} as const

/** 问卷结果页类型 */
export const SurveyResultTypeEnum = {
  THANKS: 0, // 感谢语
  REDIRECT: 1, // 跳转链接
  VOTE: 2, // 投票结果
  EVALUATION: 3 // 测评结果
} as const

/** 问卷对外收集状态 */
export const SurveyCollectStateEnum = {
  NOT_STARTED: 0, // 未开始
  OPEN: 1, // 收集中
  PAUSED: 2, // 已暂停
  FULL: 3, // 已满
  ENDED: 4, // 已结束
  NEED_LOGIN: 5, // 需登录
  NOT_IN_PERIOD: 6 // 不在可填写时段
} as const

export const SurveyWeekdayOptions = [
  { label: '周一', value: 1 },
  { label: '周二', value: 2 },
  { label: '周三', value: 3 },
  { label: '周四', value: 4 },
  { label: '周五', value: 5 },
  { label: '周六', value: 6 },
  { label: '周日', value: 7 }
] // 星期选项

/** 答卷提交结果 */
export const SurveySubmitOutcomeEnum = {
  SUBMITTED: 1, // 提交成功
  SCREENED_OUT: 2, // 甄别淘汰
  DUPLICATED: 3 // 重复提交
} as const

/** 填报表单的预填答案来源 */
export const SurveyDraftSourceEnum = {
  DRAFT: 'draft', // 云端暂存草稿
  LAST_ANSWER: 'last_answer' // 上次已提交答卷
} as const

/** 公开查询的字段权限 */
export const SurveyShareQueryFieldPermissionEnum = {
  HIDDEN: 0, // 隐藏
  READ: 1, // 只读
  WRITE: 2 // 可修改
} as const

/** 问卷管理端需要单独处理的错误码 */
export const SurveyErrorCodeEnum = {
  DRAFT_CONFLICT: 1061002019 // 草稿已被他人修改
} as const

/** 问卷分享页需要单独处理的错误码 */
export const SurveyShareErrorCodeEnum = {
  QUOTA_FULL: 1061006004, // 名额已满
  BOOKING_SLOT_EXPIRED: 1061006008, // 预约时段已截止
  QUOTA_CROSS_FULL: 1061006011, // 交叉配额已满
  CODE_INVALID: 1061013000, // 链接无效或已失效
  NOT_OPEN: 1061013001, // 当前不可填写
  PASSWORD_ERROR: 1061013002, // 访问密码错误
  PASSWORD_CHANGED: 1061013003, // 访问密码已变更
  IDENTITY_INVALID: 1061013004, // 身份核对失败
  VERSION_OUTDATED: 1061013005, // 问卷已发布新版本
  CAPTCHA_ERROR: 1061013008, // 滑块验证未通过
  ANSWER_TOTAL_FULL: 1061013011, // 回收总量已满
  REPORT_CLOSED: 1061013021, // 公开统计报表未开启
  CHANNEL_DISABLED: 1061013027, // 投放渠道已暂停收集
  TOKEN_INVALID: 1061013028, // 访问凭证已失效
  SURVEY_WECHAT_ONLY: 1061013029, // 仅允许在微信内填写
  SURVEY_WECHAT_AUTH_REQUIRED: 1061013030, // 需要先完成微信授权
  SURVEY_WECHAT_LIMIT_EXCEEDED: 1061013031, // 当前微信号已达到填写次数上限
  SURVEY_WECHAT_NOT_CONFIGURED: 1061013032, // 微信公众号未配置或暂不可用
  ANSWER_RANDOM_DRAW_INVALID: 1061013036, // 抽题结果已失效
  ANSWER_NOT_EXISTS: 1061009000 // 答卷不存在，修改时密码、条件不符也返回该错误
} as const

/** 问卷模板类型 */
export const SurveyTemplateTypeEnum = {
  SURVEY: 1, // 问卷模板
  THEME: 2, // 主题皮肤
  QUESTION: 3 // 常用题组
} as const

export const SurveyTemplateTypeOptions = [
  { label: '问卷模板', value: SurveyTemplateTypeEnum.SURVEY },
  { label: '主题皮肤', value: SurveyTemplateTypeEnum.THEME },
  { label: '常用题组', value: SurveyTemplateTypeEnum.QUESTION }
] // 问卷模板类型选项

/** 问卷名额类型 */
export const SurveyOptionQuotaTypeEnum = {
  OPTION: 1, // 选项
  MATRIX: 2, // 矩阵单元格
  BOOKING: 3, // 预约时段
  CROSS: 4 // 交叉配额
} as const

/** 问卷名额满额策略 */
export const SurveyQuotaFullStrategyEnum = {
  DISABLE_OPTION: 1, // 禁选该项
  STOP_COLLECT: 2 // 提示停收
} as const

/** 问卷填报对象类型 */
export const SurveyRespondentTypeEnum = {
  INTERNAL: 1, // 内部员工
  EXTERNAL: 2, // 外部白名单
  WECHAT: 3 // 微信用户，由微信授权自动登记，不在名单中展示
} as const

/** 问卷填报对象来源 */
export const SurveyRespondentSourceEnum = {
  ASSIGNED: 1, // 管理员指定
  AUTO: 2 // 自动登记
} as const

/** 问卷填报对象填写状态 */
export const SurveyRespondentFillStatusEnum = {
  UNFILLED: 0, // 未填写
  DRAFT: 1, // 暂存中
  FILLED: 2, // 已填写
  VISITED: 3 // 已访问，打开过表单但没有暂存与提交
} as const

export const SurveyRespondentFillStatusOptions = [
  { label: '未填写', value: SurveyRespondentFillStatusEnum.UNFILLED, tagType: 'info' },
  { label: '已访问', value: SurveyRespondentFillStatusEnum.VISITED, tagType: 'primary' },
  { label: '暂存中', value: SurveyRespondentFillStatusEnum.DRAFT, tagType: 'warning' },
  { label: '已填写', value: SurveyRespondentFillStatusEnum.FILLED, tagType: 'success' }
] as const // 问卷填报对象填写状态选项

/** 答卷状态 */
export const SurveyAnswerStatusEnum = {
  VALID: 1, // 有效
  INVALID: 2, // 作废
  SCREENED: 3 // 甄别淘汰
} as const

/** 答卷审核状态 */
export const SurveyAnswerAuditStatusEnum = {
  NONE: 0, // 无需审核
  PENDING: 1, // 待审核
  APPROVED: 2, // 通过
  REJECTED: 3 // 不通过
} as const

export const SurveyAnswerAuditStatusOptions = [
  { label: '无需审核', value: SurveyAnswerAuditStatusEnum.NONE, tagType: 'info' },
  { label: '待审核', value: SurveyAnswerAuditStatusEnum.PENDING, tagType: 'warning' },
  { label: '通过', value: SurveyAnswerAuditStatusEnum.APPROVED, tagType: 'success' },
  { label: '不通过', value: SurveyAnswerAuditStatusEnum.REJECTED, tagType: 'danger' }
] as const // 答卷审核状态选项

/** 答卷题目筛选的条件关系 */
export const SurveyAnswerFilterLogicEnum = {
  AND: 'and', // 满足全部条件
  OR: 'or' // 满足任一条件
} as const

export const SurveyAnswerFilterLogicOptions = [
  { label: '满足全部条件（且）', value: SurveyAnswerFilterLogicEnum.AND },
  { label: '满足任一条件（或）', value: SurveyAnswerFilterLogicEnum.OR }
] // 答卷题目筛选的条件关系选项

/** 答卷题目筛选的操作符 */
export const SurveyAnswerFilterOperatorEnum = {
  EQ: 'eq', // 等于
  NE: 'ne', // 不等于
  LIKE: 'like', // 包含
  NOT_LIKE: 'not_like', // 不包含
  GT: 'gt', // 大于
  GTE: 'gte', // 大于等于
  LT: 'lt', // 小于
  LTE: 'lte', // 小于等于
  BETWEEN: 'between', // 介于，含两端
  IS_NULL: 'is_null', // 为空
  NOT_NULL: 'not_null' // 不为空
} as const

/** 答卷导出格式 */
export const SurveyAnswerExportFormatEnum = {
  EXCEL: 'excel', // Excel
  CSV: 'csv', // CSV
  SPSS: 'spss', // SPSS 数据与语法脚本压缩包
  ZIP: 'zip', // Excel 与附件压缩包
  ATTACHMENT: 'attachment' // 仅附件，使用单独的导出接口
} as const

export const SurveyAnswerExportFormatOptions = [
  { label: 'Excel (.xlsx)', value: SurveyAnswerExportFormatEnum.EXCEL },
  { label: 'CSV (.csv)', value: SurveyAnswerExportFormatEnum.CSV },
  { label: 'SPSS (.zip)', value: SurveyAnswerExportFormatEnum.SPSS },
  { label: 'Excel + 附件 (.zip)', value: SurveyAnswerExportFormatEnum.ZIP },
  { label: '仅导出附件 (.zip)', value: SurveyAnswerExportFormatEnum.ATTACHMENT }
] // 答卷导出格式选项

/** 答卷填写设备 */
export const SurveyDeviceEnum = {
  PC: 1, // 电脑
  MOBILE: 2, // 手机
  TABLET: 3 // 平板
} as const

/** 问卷预览设备 */
export const SurveyPreviewDeviceEnum = {
  PC: 'pc', // 电脑
  MOBILE: 'mobile' // 手机
} as const

export const SurveyPreviewDeviceOptions = [
  { label: '电脑', value: SurveyPreviewDeviceEnum.PC },
  { label: '手机', value: SurveyPreviewDeviceEnum.MOBILE }
] // 问卷预览设备选项

/** 问卷文本题统计视图 */
export const SurveyTextStatViewEnum = {
  LIST: 'list', // 最近作答
  WORD_CLOUD: 'word_cloud' // 词云图
} as const

export const SurveyTextStatViewOptions = [
  { label: '最近作答', value: SurveyTextStatViewEnum.LIST },
  { label: '词云图', value: SurveyTextStatViewEnum.WORD_CLOUD }
] // 问卷文本题统计视图选项

/** 问卷 Webhook 渠道预设 */
export const SurveyWebhookPresetEnum = {
  GENERIC: 0, // 通用 JSON
  WECOM: 1, // 企业微信机器人
  DINGTALK: 2, // 钉钉机器人
  FEISHU: 3 // 飞书机器人
} as const

/** 问卷 Webhook 事件 */
export const SurveyWebhookEventEnum = {
  ANSWER_SUBMIT: 0, // 答卷提交
  ANSWER_STATUS_CHANGE: 1, // 答卷状态变更
  ANSWER_UPDATE: 2, // 答卷修改
  ANSWER_DELETE: 3 // 答卷删除
} as const

export const SurveyWebhookEventOptions = [
  { label: '答卷提交', value: SurveyWebhookEventEnum.ANSWER_SUBMIT },
  { label: '答卷修改', value: SurveyWebhookEventEnum.ANSWER_UPDATE },
  { label: '答卷删除', value: SurveyWebhookEventEnum.ANSWER_DELETE },
  { label: '答卷作废或恢复', value: SurveyWebhookEventEnum.ANSWER_STATUS_CHANGE }
] // 问卷 Webhook 事件选项

/** 问卷 Webhook 请求方式 */
export const SurveyWebhookMethodEnum = {
  POST: 'POST', // POST
  PUT: 'PUT', // PUT
  GET: 'GET' // GET
} as const

export const SurveyWebhookMethodOptions = [
  { label: 'POST', value: SurveyWebhookMethodEnum.POST },
  { label: 'PUT', value: SurveyWebhookMethodEnum.PUT },
  { label: 'GET', value: SurveyWebhookMethodEnum.GET }
] // 问卷 Webhook 请求方式选项

/** 问卷 Webhook 投递状态 */
export const SurveyWebhookLogStatusEnum = {
  PENDING: 0, // 待发送
  SENDING: 10, // 发送中
  SUCCESS: 20, // 成功
  FAILED: 30 // 失败
} as const

/** 问卷 OCR 识别场景 */
export const SurveyOcrSceneEnum = {
  GENERAL_TEXT: 'general_text', // 通用文字
  ID_CARD: 'id_card', // 身份证
  BUSINESS_LICENSE: 'business_license', // 营业执照
  BANK_CARD: 'bank_card' // 银行卡
} as const

export const SurveyOcrSceneOptions = [
  {
    label: '通用文字',
    value: SurveyOcrSceneEnum.GENERAL_TEXT,
    defaultField: 'text',
    fields: [{ field: 'text', label: '识别文字' }]
  },
  {
    label: '身份证',
    value: SurveyOcrSceneEnum.ID_CARD,
    defaultField: 'idNumber',
    fields: [
      { field: 'name', label: '姓名' },
      { field: 'idNumber', label: '身份证号' },
      { field: 'gender', label: '性别' },
      { field: 'nation', label: '民族' },
      { field: 'birthDate', label: '出生日期' },
      { field: 'address', label: '住址' }
    ]
  },
  {
    label: '营业执照',
    value: SurveyOcrSceneEnum.BUSINESS_LICENSE,
    defaultField: 'creditCode',
    fields: [
      { field: 'companyName', label: '企业名称' },
      { field: 'creditCode', label: '统一社会信用代码' },
      { field: 'legalPerson', label: '法定代表人' },
      { field: 'address', label: '住所' },
      { field: 'registerDate', label: '成立日期' }
    ]
  },
  {
    label: '银行卡',
    value: SurveyOcrSceneEnum.BANK_CARD,
    defaultField: 'bankCardNo',
    fields: [
      { field: 'bankCardNo', label: '银行卡号' },
      { field: 'bankName', label: '开户银行' },
      { field: 'cardType', label: '卡类型' }
    ]
  }
] // 问卷 OCR 识别场景选项，fields 为可提取的字段，defaultField 为默认回填到本题的主要字段
