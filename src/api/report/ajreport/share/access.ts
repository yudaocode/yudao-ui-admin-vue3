import type { AxiosRequestConfig } from 'axios'
import type {
  AjDashboardGetDataReqVO,
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO,
  AjDashboardDesignRespVO
} from '../dashboard'
import axios from 'axios'

import { config } from '@/config/axios/config'

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 分享信息 Response VO：只有渲染入口需要的字段 */
export interface AjShareInfoRespVO {
  reportType: string // 报表类型：screen、excel、word、pdf、print
  reportName: string // 报表名称
  passwordRequired: boolean // 是否需要分享码
}

/** 分享码校验 Response VO：访问令牌 */
export interface AjShareVerifyRespVO {
  accessToken: string // 访问令牌
  expiresIn: number // 有效秒数
}

/** 匿名数据报表 Response VO：只含可公开的字段，不含编号、版本号、审计字段 */
export interface AjShareDocumentRespVO {
  reportName?: string // 报表名称
  reportType?: string // 报表类型：excel、word、pdf
  reportCode?: string // 仅 Excel 报表
  setCodes?: string[] // 数据集编码：仅 Excel 报表
  setParam?: string // 查询参数 JSON：仅 Excel 报表，返回时才显示查询表单
  content?: string // 报表快照 JSON：Excel 为工作簿快照，Word、PDF 只在预览时返回
}

/** 匿名数据报表预览、导出、打印 Request VO：报表与数据范围以库里保存的为准 */
export interface AjShareDocumentReqVO {
  setParam?: string // 查询参数 JSON
  exportType?: string // 导出类型：Excel 报表导出必填，见 AJ_EXCEL_EXPORT_TYPE；Word、PDF 不传
}

/** 匿名打印模板 Response VO：不含模板编号、版本号 */
export interface AjSharePrintRespVO {
  reportName?: string // 模板名称
  reportType?: string // 固定 print
  content?: string // 模板 JSON：{ paper, template }
  dataSetBound?: boolean // 是否关联了数据集：false 时不需要取数
}

/** 匿名打印取数 Request VO：数据集以库里保存的关联为准 */
export interface AjSharePrintReqVO {
  setParam?: string // 查询参数 JSON：只接受数据集声明过的参数
}

/** 匿名分享接口错误：code 为后端业务码，没有收到应答时为 NETWORK_ERROR */
export class AjShareAccessApiError extends Error {
  code: number | string

  constructor(code: number | string, message: string) {
    super(message)
    this.name = 'AjShareAccessApiError'
    this.code = code
  }
}

export const NETWORK_ERROR_CODE = 'NETWORK_ERROR'

/** 匿名请求客户端：不带登录令牌和租户头，遇到 401 不弹重新登录、不跳登录页 */
const accessClient = axios.create({
  baseURL: config.base_url,
  timeout: AJ_DATA_REQUEST_TIMEOUT,
  withCredentials: false
})

/** 取出统一返回的 data，业务码不是 0 或 200 时抛出 AjShareAccessApiError */
const unwrap = <T>(body: any): T => {
  if (!body || typeof body !== 'object') {
    throw new AjShareAccessApiError('NO_RESPONSE', '分享链接已失效或访问出错')
  }
  if (body.code !== 0 && body.code !== 200) {
    throw new AjShareAccessApiError(body.code, body.msg || '分享链接已失效或访问出错')
  }
  return body.data as T
}

/** 发出请求：HTTP 层失败时转成 AjShareAccessApiError，优先用后端的错误码和提示 */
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

/** 发出请求并取出统一返回的 data */
const send = async <T>(option: AxiosRequestConfig) => {
  return unwrap<T>((await request(option)).data)
}

/** 取文件流：失败时后端返回 JSON，按统一返回解析出错误 */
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

/** 访问令牌放在请求头 Aj-Share-Token 里 */
const withToken = (shareToken: string) => ({ 'Aj-Share-Token': shareToken })

/** 查询分享基本信息：不存在、已禁用、已过期时统一返回链接已失效 */
export const getShareAccessInfo = async (code: string) => {
  return await send<AjShareInfoRespVO>({
    method: 'GET',
    url: '/report/aj/share-access/get',
    params: { code }
  })
}

/** 校验分享码，换取访问令牌：没有分享码时 password 传空串 */
export const verifyShareAccess = async (code: string, password?: string) => {
  return await send<AjShareVerifyRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/verify',
    data: { code, password: password || '' }
  })
}

/** 查询大屏设计内容（匿名）：报表不存在时返回空对象 */
export const getShareDashboard = async (shareToken: string) => {
  return await send<AjDashboardDesignRespVO>({
    method: 'GET',
    url: '/report/aj/share-access/dashboard',
    headers: withToken(shareToken)
  })
}

/** 查询大屏单个图层的数据（匿名）：数据集必须是该大屏已保存组件引用的 */
export const getShareDashboardData = async (shareToken: string, data: AjDashboardGetDataReqVO) => {
  return await send<AjDashboardDataRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/dashboard-data',
    data,
    headers: withToken(shareToken)
  })
}

/** 查询大屏表格组件的数据分页（匿名）：contextData 带 pageNo、pageSize */
export const getShareDashboardDataPage = async (
  shareToken: string,
  data: AjDashboardGetDataReqVO
) => {
  return await send<AjDashboardDataPageRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/dashboard-data-page',
    data,
    headers: withToken(shareToken)
  })
}

/** 查询数据报表（匿名）：还没保存过内容时返回空 */
export const getShareDocument = async (shareToken: string) => {
  return await send<AjShareDocumentRespVO | null>({
    method: 'GET',
    url: '/report/aj/share-access/document',
    headers: withToken(shareToken)
  })
}

/** 预览数据报表（匿名） */
export const previewShareDocument = async (shareToken: string, data: AjShareDocumentReqVO) => {
  return await send<AjShareDocumentRespVO>({
    method: 'POST',
    url: '/report/aj/share-access/document-preview',
    data,
    headers: withToken(shareToken)
  })
}

/** 导出数据报表（匿名）：返回文件流 */
export const exportShareDocument = async (shareToken: string, data: AjShareDocumentReqVO) => {
  return await receiveFile({
    method: 'POST',
    url: '/report/aj/share-access/document-export',
    data,
    headers: withToken(shareToken)
  })
}

/** 打印数据报表（匿名）：目前只支持 Word 报表，返回 PDF 文件流 */
export const printShareDocument = async (shareToken: string, data: AjShareDocumentReqVO) => {
  return await receiveFile({
    method: 'POST',
    url: '/report/aj/share-access/document-print',
    data,
    headers: withToken(shareToken)
  })
}

/** 查询打印模板（匿名） */
export const getSharePrint = async (shareToken: string) => {
  return await send<AjSharePrintRespVO | null>({
    method: 'GET',
    url: '/report/aj/share-access/print',
    headers: withToken(shareToken)
  })
}

/** 按打印模板关联的数据集取数（匿名）：没有关联数据集时返回空数组 */
export const getSharePrintData = async (shareToken: string, data: AjSharePrintReqVO = {}) => {
  return await send<Record<string, any>[]>({
    method: 'POST',
    url: '/report/aj/share-access/print-data',
    data,
    headers: withToken(shareToken)
  })
}
