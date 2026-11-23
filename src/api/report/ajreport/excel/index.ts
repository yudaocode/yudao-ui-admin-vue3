import axios from 'axios'
import request from '@/config/axios'
import { config } from '@/config/axios/config'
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

/** 导出类型（取值同源 ExportTypeEnum） */
// TODO @AI：放到 constants 里噢；
export const AJ_EXCEL_EXPORT_TYPE = {
  EXCEL: 'gaea_template_excel',
  PDF: 'gaea_template_pdf'
} as const

/** 导出请求 */
export interface AjExcelExportReqVO {
  reportCode?: string
  setParam?: string
  exportType: string // 取值见 AJ_EXCEL_EXPORT_TYPE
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

// ========== 匿名分享端（请求头 Aj-Share-Token，不带登录令牌，401 不跳登录页） ==========

// TODO @AI：是不是不应该 share？
/**
 * 匿名请求专用的 axios 实例：不使用宿主的 service，因为它会附带登录令牌、租户头，
 * 且遇到 401 会弹出重新登录并跳转登录页。基地址取宿主同一规则。
 */
const shareClient = axios.create({
  baseURL: config.base_url,
  timeout: AJ_DATA_REQUEST_TIMEOUT,
  withCredentials: false
})

const SHARE_TOKEN_HEADER = 'Aj-Share-Token'

/** 匿名接口的统一错误：message 取后端返回的 msg */
const toShareError = (message?: string) => new Error(message || '链接已失效或访问出错')

/** 解析统一返回 { code, data, msg }，非成功码抛出带后端提示的 Error */
const unwrapShare = <T>(body: any): T => {
  if (!body || typeof body !== 'object') {
    throw toShareError()
  }
  const code = body.code ?? config.result_code
  if (code !== 0 && code !== 200) {
    throw toShareError(body.msg)
  }
  return body.data as T
}

const shareRequest = async <T>(
  shareToken: string,
  option: { method: 'GET' | 'POST'; url: string; data?: any }
): Promise<T> => {
  try {
    const response = await shareClient.request({
      ...option,
      headers: { [SHARE_TOKEN_HEADER]: shareToken, 'Content-Type': 'application/json' }
    })
    return unwrapShare<T>(response.data)
  } catch (error: any) {
    // 后端按 HTTP 错误状态返回时，也尽量取出 msg
    throw toShareError(error?.response?.data?.msg ?? error?.message)
  }
}

// 获取 Excel 报表（匿名）：报表由令牌决定
export const getExcelByShare = async (shareToken: string) => {
  return await shareRequest<AjExcelVO | null>(shareToken, {
    method: 'GET',
    url: '/report/aj/share-access/excel'
  })
}

// 预览（匿名）：请求体只带查询参数，数据范围以库里保存的为准
export const previewExcelByShare = async (shareToken: string, data: AjExcelPreviewReqVO) => {
  return await shareRequest<AjExcelVO>(shareToken, {
    method: 'POST',
    url: '/report/aj/share-access/excel-preview',
    data
  })
}

// 导出（匿名）：返回文件流
export const exportExcelByShare = async (shareToken: string, data: AjExcelExportReqVO) => {
  let response
  try {
    response = await shareClient.request<Blob>({
      method: 'POST',
      url: '/report/aj/share-access/excel-export',
      data,
      responseType: 'blob',
      headers: { [SHARE_TOKEN_HEADER]: shareToken, 'Content-Type': 'application/json' }
    })
  } catch (error: any) {
    throw toShareError(error?.message)
  }
  const blob = response.data
  // 失败时后端返回 JSON，而不是文件流
  if (blob.type.includes('application/json')) {
    let body: any
    try {
      body = JSON.parse(await blob.text())
    } catch {
      throw toShareError()
    }
    unwrapShare(body)
    throw toShareError()
  }
  return blob
}
