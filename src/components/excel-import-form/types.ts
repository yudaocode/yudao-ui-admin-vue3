/** Excel 导入请求：file 为所选文件，updateSupport 为是否更新已经存在的数据 */
export type ExcelImportApi<T = any> = (file: File, updateSupport: boolean) => Promise<T>

/** Excel 导入模板下载请求 */
export type ExcelImportTemplateApi = () => Promise<Blob>

/** Excel 导入结果汇总，用于拼接标准提示文案 */
export interface ExcelImportSummary {
  createNames: string[] // 新增成功的名称
  updateNames: string[] // 更新成功的名称
  failureNames: Record<string, string> // 导入失败的名称 → 失败原因
}
