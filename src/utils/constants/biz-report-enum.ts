/** 数据集权限码 */
export const AJ_DATA_SET_PERMISSION = {
  QUERY: 'report:aj:data-set:query',
  CREATE: 'report:aj:data-set:create',
  UPDATE: 'report:aj:data-set:update',
  DELETE: 'report:aj:data-set:delete',
  COPY: 'report:aj:data-set:copy',
  SCRIPT: 'report:aj:data-set:script' // 脚本权限：JS 校验规则、JS/Groovy 数据转换
} as const

/** 数据集类型取值；下拉、展示用字典 DICT_TYPE.REPORT_AJ_DATA_SET_TYPE */
export const AJ_DATA_SET_TYPE = { SQL: 'sql', HTTP: 'http' }

/**
 * 经 HTTP 请求执行的数据源类型；
 * 数据源精简列表只返回后端支持的类型，其余类型都是关系型数据库（JDBC）
 */
export const AJ_HTTP_DATA_SOURCE_TYPES = ['http', 'elasticsearch_sql']

/** MongoDB 数据源类型：数据集的查询是 JSON 查询配置，见后端 AjMongoExecutor */
export const AJ_MONGODB_DATA_SOURCE_TYPES = ['mongodb']

/** Redis 数据源类型：数据集的查询是 JSON 查询配置，见后端 AjRedisExecutor */
export const AJ_REDIS_DATA_SOURCE_TYPES = ['redis']

/** 数据源的执行方式：数据集表单按它切换查询写法、参数说明和补全 */
export const AJ_DATA_SOURCE_FAMILY = {
  JDBC: 'jdbc',
  HTTP: 'http',
  MONGODB: 'mongodb',
  REDIS: 'redis'
} as const

export type AjDataSourceFamily = (typeof AJ_DATA_SOURCE_FAMILY)[keyof typeof AJ_DATA_SOURCE_FAMILY]

/** 数据源连接表单字段的输入框类型（AjDataSourceTypeRespVO.Field 的 inputType）；SELECT 是保留的下拉写法，后端当前不返回 */
export const AJ_DATA_SOURCE_INPUT_TYPE = {
  TEXT: 'text',
  PASSWORD: 'password',
  TEXTAREA: 'textarea',
  SELECT: 'select'
} as const

/** 数据转换类型取值；js、javaBean 是脚本，需要脚本权限；下拉用字典 DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE */
export const AJ_TRANSFORM_TYPE = { JS: 'js', GROOVY: 'javaBean', DICT: 'dict' }

/** 数据转换的执行阶段，对应后端 AjDataSetTransformStageEnum；空按后置 */
export const AJ_TRANSFORM_STAGE = { BEFORE: 'before', AFTER: 'after' }

/** 属于脚本的转换类型 */
export const AJ_SCRIPT_TRANSFORM_TYPES = [AJ_TRANSFORM_TYPE.JS, AJ_TRANSFORM_TYPE.GROOVY]

/** 数据集结果缓存时长上限（秒）；实际还受 yudao.report.ajreport.cache.max-ttl-seconds 限制 */
export const AJ_DATA_SET_CACHE_TIME_MAX = 86400

/** 分页参数名：数据集里带这两个参数时名称不可改 */
export const AJ_PAGE_PARAM_NAMES = ['pageNo', 'pageSize']

/** 查询内容长度上限（query 是 text 列；HTTP 类型的请求配置也存在 query） */
export const AJ_QUERY_MAX_LENGTH = 21845

/** 结果样例长度上限（sample_result 是 mediumtext 列） */
export const AJ_SAMPLE_RESULT_MAX_LENGTH = 262144

/** 参数校验规则长度上限 */
export const AJ_VALIDATION_SCRIPT_MAX_LENGTH = 2048

/** 数据转换内容长度上限 */
export const AJ_TRANSFORM_SCRIPT_MAX_LENGTH = 10800

/** 编码类字段允许的字符：英文字母、数字、下划线（同源 validateEngOrNum） */
export const AJ_CODE_PATTERN = /^[_a-zA-Z0-9]+$/

/** 报表类型取值；下拉、展示用字典 DICT_TYPE.REPORT_AJ_REPORT_TYPE */
export const AJ_REPORT_TYPE = {
  DASHBOARD: 'screen',
  EXCEL: 'excel',
  WORD: 'word',
  PDF: 'pdf',
  PRINT: 'print'
} as const

/** 数据报表（文档域）可新建的类型：Excel、Word、PDF */
export const AJ_DOCUMENT_TYPES: string[] = [
  AJ_REPORT_TYPE.EXCEL,
  AJ_REPORT_TYPE.WORD,
  AJ_REPORT_TYPE.PDF
]

/** 可见范围：0 全部；1 指定用户、角色（创建人始终可见） */
export const AJ_VIEW_SCOPE = { ALL: 0, SPECIFIED: 1 } as const

/**
 * 大屏 ZIP 导出方式（接口参数 showDataSet）：0、1 同源；
 * 2 是完整包，附带数据集定义 dataset.json，需要数据集查询权限
 */
export const AJ_DASHBOARD_EXPORT_TYPE = { STATIC: 0, DYNAMIC: 1, WITH_DATA_SET: 2 } as const

/** 大屏查看器的适配方式；各取值的含义见 AJ_DASHBOARD_FIT_OPTIONS */
export const AJ_DASHBOARD_FIT_MODE = {
  CONTAIN: 1,
  WIDTH: 2,
  HEIGHT: 3,
  FILL: 4,
  FLUID: 5
} as const

export type AjDashboardFitMode = (typeof AJ_DASHBOARD_FIT_MODE)[keyof typeof AJ_DASHBOARD_FIT_MODE]

/** Excel 报表导出类型（源 ExportTypeEnum 的 gaea_template_* 取值已不再接受） */
export const AJ_EXCEL_EXPORT_TYPE = {
  EXCEL: 'excel',
  PDF: 'pdf',
  WORD: 'word' // 芋道新增：导出 Word（docx），源没有
} as const

/** Excel 查看设置：查询参数的控件类型（上游跟进 UP-F01） */
export const AJ_EXCEL_PARAM_TYPE = {
  TEXT: 'text',
  NUMBER: 'number',
  DATE: 'date',
  DATETIME: 'datetime',
  SELECT: 'select'
} as const

/** 分享链接已失效的错误码（后端 AJ_SHARE_LINK_INVALID）：令牌失效、分享撤销、过期统一返回 */
export const AJ_SHARE_LINK_INVALID_CODE = '1003002191'

/** 权限码 */
export const AJ_PERMISSION = {
  // 文档域：Excel、Word、PDF 共用一组权限
  DOCUMENT: {
    query: 'report:aj:document:query',
    create: 'report:aj:document:create',
    update: 'report:aj:document:update',
    delete: 'report:aj:document:delete',
    design: 'report:aj:document:design',
    share: 'report:aj:document:share'
  },
  // 大屏域
  DASHBOARD: {
    query: 'report:aj:dashboard:query',
    create: 'report:aj:dashboard:create',
    update: 'report:aj:dashboard:update',
    delete: 'report:aj:dashboard:delete',
    design: 'report:aj:dashboard:design',
    export: 'report:aj:dashboard:export',
    import: 'report:aj:dashboard:import',
    share: 'report:aj:dashboard:share'
  },
  // 打印域
  PRINT: {
    query: 'report:aj:print:query',
    create: 'report:aj:print:create',
    update: 'report:aj:print:update',
    delete: 'report:aj:print:delete',
    design: 'report:aj:print:design',
    share: 'report:aj:print:share'
  }
} as const
