/** 数据源的执行方式，与后端 AjDataSourceTypeEnum.Family 一致：数据集表单按它切换查询写法、参数说明和补全 */
export const AJ_DATA_SOURCE_FAMILY = {
  JDBC: 'jdbc',
  HTTP: 'http',
  MONGODB: 'mongodb',
  REDIS: 'redis'
} as const

export type AjDataSourceFamily = (typeof AJ_DATA_SOURCE_FAMILY)[keyof typeof AJ_DATA_SOURCE_FAMILY]

/** 数据转换类型取值，与后端 AjDataSetTransformTypeEnum 一致；js、javaBean 是脚本，需要脚本权限；下拉用字典 DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE */
export const AJ_TRANSFORM_TYPE = { JS: 'js', GROOVY: 'javaBean', DICT: 'dict' }

/** 报表类型取值，与后端 AjReportTypeEnum 一致；下拉、展示用字典 DICT_TYPE.REPORT_AJ_REPORT_TYPE */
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

/** 可见范围，与后端一致：0 全部；1 指定用户、角色（创建人始终可见） */
export const AJ_VIEW_SCOPE = { ALL: 0, SPECIFIED: 1 } as const

/**
 * 大屏 ZIP 导出方式（接口参数 showDataSet），与后端 AjDashboardExportTypeEnum 一致：0、1 同源；
 * 2 是完整包，附带数据集定义 dataset.json，需要数据集查询权限
 */
export const AJ_DASHBOARD_EXPORT_TYPE = { STATIC: 0, DYNAMIC: 1, WITH_DATA_SET: 2 } as const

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
  DATA_SET_SCRIPT: 'report:aj:data-set:script',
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
}
