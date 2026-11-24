import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** Excel 报表（形状同源 ReportExcelDto） */
export interface AjExcelVO {
  id?: number
  reportCode: string
  reportName?: string
  reportType?: string
  setCodes?: string // 数据集编码，以 | 分隔
  setParam?: string // 数据集查询参数，JSON 字符串：{ 数据集编码: { 参数名: 值 } }
  content?: string // Luckysheet 工作表 JSON 字符串
  total?: number
  version?: number // 版本号：设计器保存时带回；匿名分享不返回
  createTime?: Date
  updateTime?: Date
}

/** 保存 Excel 报表请求（按 reportCode 新增或更新） */
export interface AjExcelSaveReqVO {
  reportCode: string
  setCodes: string // 数据集编码，以 | 分隔
  setParam: string // JSON 字符串
  content: string // Luckysheet 工作表 JSON 字符串
  version?: number | null // 版本号：首次保存为空，之后带回详情或上次保存返回的版本号
}

/** 预览请求：setParam 为数据集查询参数的 JSON 字符串 */
export interface AjExcelPreviewReqVO {
  reportCode?: string
  setParam?: string
}

// TODO @AI：放到 constants 里噢；DONE：导出类型 AJ_EXCEL_EXPORT_TYPE 只在 views/report/ajreport/utils/constants.ts 定义一处（原本这里和 api/report/ajreport/constants.ts 各有一份）

/** 导出请求 */
export interface AjExcelExportReqVO {
  reportCode?: string
  setParam?: string
  exportType: string // 取值见 utils/constants.ts 的 AJ_EXCEL_EXPORT_TYPE
  rowDatas?: string // 当前表格各行单元格（含样式）的 JSON 字符串，源导出时一并提交
}

// ========== 管理端（需要登录令牌与权限） ==========

// 获取 Excel 报表（设计器、查看器用）；还没有保存过时返回空
export const getExcel = async (reportCode: string) => {
  return await request.get<AjExcelVO | null>({
    url: '/report/aj/excel/get',
    params: { reportCode }
  })
}

// 保存 Excel 报表：返回保存后的版本号，版本号不一致时后端提示数据已被修改
export const saveExcel = async (data: AjExcelSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/excel/save', data })
}

// 预览：返回带查询参数替换后数据的报表
export const previewExcel = async (data: AjExcelPreviewReqVO) => {
  return await request.post<AjExcelVO>({
    url: '/report/aj/excel/preview',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 导出：返回文件流（Excel 或 PDF）
export const exportExcel = async (data: AjExcelExportReqVO) => {
  return (await request.postOriginal({
    url: '/report/aj/excel/export',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    responseType: 'blob'
  })) as unknown as Blob
}
