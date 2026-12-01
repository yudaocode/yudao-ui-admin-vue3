import axios, { type AxiosRequestConfig } from 'axios'
import { config } from '@/config/axios/config'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'
import type {
  AjDashboardChartReqVO,
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO,
  AjDashboardObjectVO
} from '../dashboard'
import type { AjExcelExportReqVO, AjExcelPreviewReqVO } from '../excel'

/**
 * AJ 报表匿名分享访问接口：分享信息、分享码校验，以及凭访问令牌读取大屏、Excel、Word、PDF 套打
 *
 * 不使用宿主的请求封装：匿名请求不带登录令牌和租户头，遇到 401 也不能弹出重新登录或跳登录页
 */
const accessClient = axios.create({
  baseURL: config.base_url,
  timeout: AJ_DATA_REQUEST_TIMEOUT,
  withCredentials: false
})

/** 分享信息：只有渲染入口需要的最少字段 */
export interface AjShareAccessInfoVO {
  reportType: string // 报表类型：screen 大屏；excel Excel 报表；word Word 报表；pdf PDF 套打
  reportName: string
  passwordRequired: boolean // 是否需要分享码
}

/** 匿名 Excel 报表：详情、预览同一份公开字段（同后端 AjShareExcelRespVO），不含编号、版本号、审计字段 */
export interface AjShareExcelVO {
  reportName?: string
  reportCode: string
  setCodes?: string[] // 数据集编码
  setParam?: string // 数据集查询参数，JSON 字符串：{ 数据集编码: { 参数名: 值 } }
  content?: string // Univer 工作簿快照的 JSON 字符串
  reportType?: string
  total?: number
}

/** 校验通过后的访问令牌 */
export interface AjShareAccessTokenVO {
  accessToken: string
  expiresIn: number // 有效秒数
}

/** 匿名分享接口错误：code 为后端业务码；网络不通、超时等没有收到后端应答时为 NETWORK_ERROR */
export class AjShareAccessApiError extends Error {
  code: number | string

  constructor(code: number | string, message: string) {
    super(message)
    this.name = 'AjShareAccessApiError'
    this.code = code
  }
}

export const NETWORK_ERROR_CODE = 'NETWORK_ERROR'

const unwrap = <T>(body: any): T => {
  if (!body || typeof body !== 'object') {
    throw new AjShareAccessApiError('NO_RESPONSE', '分享链接已失效或访问出错')
  }
  if (body.code !== 0 && body.code !== 200) {
    throw new AjShareAccessApiError(body.code, body.msg || '分享链接已失效或访问出错')
  }
  return body.data as T
}

/** 发出请求；HTTP 层失败时转成 AjShareAccessApiError，优先使用后端返回的错误码和提示 */
const request = async (option: AxiosRequestConfig) => {
  try {
    return await accessClient.request(option)
  } catch (error: any) {
    const status = error?.response?.status
    throw new AjShareAccessApiError(
      error?.response?.data?.code ?? (status ? status : NETWORK_ERROR_CODE),
      error?.response?.data?.msg || (status === 401 ? '分享链接已失效' : '网络异常，请稍后重试')
    )
  }
}

const send = async <T>(option: AxiosRequestConfig) => {
  return unwrap<T>((await request(option)).data)
}

/** 访问令牌放在请求头 Aj-Share-Token 里 */
const withToken = (shareToken: string) => ({ 'Aj-Share-Token': shareToken })

// 按分享编码取分享信息；不存在、已禁用、已过期时后端统一返回「链接已失效」
export const getShareAccessInfo = async (code: string) => {
  return await send<AjShareAccessInfoVO>({
    method: 'GET',
    url: '/report/aj/share-access/get',
    params: { code }
  })
}

// 校验分享码，换取访问令牌；没有设置分享码的分享，password 传空
export const verifyShareAccess = async (code: string, password?: string) => {
  return await send<AjShareAccessTokenVO>({
    method: 'POST',
    url: '/report/aj/share-access/verify',
    data: { code, password: password || '' }
  })
}

// ========== 大屏（凭访问令牌） ==========

// 获得大屏设计（匿名）：报表由令牌决定
export const getShareDashboard = async (shareToken: string) => {
  return await send<AjDashboardObjectVO>({
    method: 'GET',
    url: '/report/aj/share-access/dashboard',
    headers: withToken(shareToken)
  })
}

// 获得组件数据（匿名）：数据集必须是该大屏已保存组件引用的
export const getShareDashboardData = async (shareToken: string, data: AjDashboardChartReqVO) => {
  return await send<AjDashboardDataRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/dashboard-data',
    data,
    headers: withToken(shareToken)
  })
}

// 表格分页取数（匿名）：同 getShareDashboardData，contextData 带 pageNo、pageSize
export const getShareDashboardDataPage = async (
  shareToken: string,
  data: AjDashboardChartReqVO
) => {
  return await send<AjDashboardDataPageRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/dashboard-data-page',
    data,
    headers: withToken(shareToken)
  })
}

// ========== Excel（凭访问令牌） ==========

// 获得 Excel 报表（匿名）：报表由令牌决定
export const getShareExcel = async (shareToken: string) => {
  return await send<AjShareExcelVO | null>({
    method: 'GET',
    url: '/report/aj/share-access/excel',
    headers: withToken(shareToken)
  })
}

// 预览 Excel 报表（匿名）：请求体只带查询参数，数据范围以库里保存的为准
export const previewShareExcel = async (shareToken: string, data: AjExcelPreviewReqVO) => {
  return await send<AjShareExcelVO>({
    method: 'POST',
    url: '/report/aj/share-access/excel-preview',
    data,
    headers: withToken(shareToken)
  })
}

/** 取文件流（匿名）：失败时后端返回 JSON 而不是文件流，按统一返回解析出错误 */
const receiveFile = async (option: AxiosRequestConfig) => {
  const response = await request({ ...option, responseType: 'blob' })
  const blob = response.data as Blob
  if (!blob.type.includes('application/json')) {
    return blob
  }
  let body: any
  try {
    body = JSON.parse(await blob.text())
  } catch {
    body = null
  }
  unwrap(body)
  throw new AjShareAccessApiError('NO_RESPONSE', '分享链接已失效或访问出错')
}

// 导出 Excel 报表（匿名）：服务端重新取数展开，写成 xlsx、PDF 或 Word（docx），返回文件流
export const exportShareExcel = async (shareToken: string, data: AjExcelExportReqVO) => {
  return await receiveFile({
    method: 'POST',
    url: '/report/aj/share-access/excel-export',
    data,
    headers: withToken(shareToken)
  })
}

// ========== Word（凭访问令牌） ==========

/** 匿名 Word 报表（同后端 AjShareWordRespVO）：不含模板原文、查询参数、数据集编码、编号、版本号；content 只在预览时返回 */
export interface AjShareWordVO {
  reportName?: string
  reportType?: string
  content?: string // 填好数据的 Univer 文档快照的 JSON 字符串
  setParam?: string // 本次实际使用的查询参数；后端返回时查询表单才显示
}

/** 匿名 Word 预览、导出、打印请求：只接受查询参数，报表与数据范围以库里保存的为准 */
export interface AjShareWordReqVO {
  setParam?: string
}

// 获得 Word 报表（匿名）：只有报表名称、类型；还没保存过内容时返回空
export const getShareWord = async (shareToken: string) => {
  return await send<AjShareWordVO | null>({
    method: 'GET',
    url: '/report/aj/share-access/word',
    headers: withToken(shareToken)
  })
}

// 预览 Word 报表（匿名）：返回服务端填好数据的文档
export const previewShareWord = async (shareToken: string, data: AjShareWordReqVO) => {
  return await send<AjShareWordVO>({
    method: 'POST',
    url: '/report/aj/share-access/word-preview',
    data,
    headers: withToken(shareToken)
  })
}

// 导出 Word 报表（匿名）：服务端重新取数生成 docx，返回文件流
export const exportShareWord = async (shareToken: string, data: AjShareWordReqVO) => {
  return await receiveFile({
    method: 'POST',
    url: '/report/aj/share-access/word-export',
    data,
    headers: withToken(shareToken)
  })
}

// 打印 Word 报表（匿名）：服务端重新取数生成 PDF，返回文件流
export const printShareWord = async (shareToken: string, data: AjShareWordReqVO) => {
  return await receiveFile({
    method: 'POST',
    url: '/report/aj/share-access/word-print',
    data,
    headers: withToken(shareToken)
  })
}

// ========== PDF 套打（凭访问令牌） ==========

/**
 * 匿名 PDF 套打报表（同后端 AjSharePdfRespVO）：不含模板原文、快照、数据集编码、查询参数、编号、版本号；
 * pdfData 只在预览时返回
 */
export interface AjSharePdfVO {
  reportName?: string
  reportType?: string
  pdfData?: string // 服务端同次生成的 PDF（base64，不带 data: 前缀，不入库）
}

/** 匿名 PDF 预览、导出请求：只接受查询参数，报表与数据范围以库里保存的为准 */
export interface AjSharePdfReqVO {
  setParam?: string
}

// 获得 PDF 套打报表（匿名）：只有报表名称、类型；还没保存过内容时返回空
export const getSharePdf = async (shareToken: string) => {
  return await send<AjSharePdfVO | null>({
    method: 'GET',
    url: '/report/aj/share-access/pdf',
    headers: withToken(shareToken)
  })
}

// 预览 PDF 套打报表（匿名）：返回服务端填好数据后生成的 PDF
export const previewSharePdf = async (shareToken: string, data: AjSharePdfReqVO) => {
  return await send<AjSharePdfVO>({
    method: 'POST',
    url: '/report/aj/share-access/pdf-preview',
    data,
    headers: withToken(shareToken)
  })
}

// 导出 PDF 套打报表（匿名）：服务端重新取数生成 PDF，返回文件流
export const exportSharePdf = async (shareToken: string, data: AjSharePdfReqVO) => {
  return await receiveFile({
    method: 'POST',
    url: '/report/aj/share-access/pdf-export',
    data,
    headers: withToken(shareToken)
  })
}
