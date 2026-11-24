// AJ 取数类请求（测试连接、数据集预览、大屏取数、Excel 预览与导出）的前端超时
// 后端 HTTP 读超时、SQL 查询超时默认都是 30 秒，连接超时 5 秒，另有脚本转换的时间；
// 前端若沿用全局 30 秒，会先于后端超时，只能看到「接口请求超时」而看不到后端返回的具体原因
export const AJ_DATA_REQUEST_TIMEOUT = 60000

/** Excel 报表导出类型（取值同源 ExportTypeEnum） */
// TODO @AI：这个应该放到 utils constants 里噢？
export const AJ_EXCEL_EXPORT_TYPE = {
  EXCEL: 'gaea_template_excel',
  PDF: 'gaea_template_pdf'
} as const
