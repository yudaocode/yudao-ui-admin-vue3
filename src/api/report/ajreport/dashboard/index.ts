import axios from 'axios'
import request from '@/config/axios'
import { config } from '@/config/axios/config'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 大屏组件的值（setup、data、position、collapse 的内容由设计器决定，后端按 JSON 原样存取） */
export interface AjDashboardWidgetValueVO {
  setup?: Record<string, any>
  data?: Record<string, any>
  position?: Record<string, any>
  collapse?: Record<string, any>
}

/** 大屏组件 */
export interface AjDashboardWidgetVO {
  type: string // 组件编码，如 widget-barchart
  value: AjDashboardWidgetValueVO
  options?: Record<string, any>
}

/** 大屏主体（对应源 ReportDashboardDto） */
export interface AjDashboardVO {
  reportCode?: string
  title?: string
  width?: number
  height?: number
  backgroundColor?: string
  backgroundImageUrl?: string
  presetLine?: string
  refreshSeconds?: number
  version?: number // 乐观锁版本号：保存时带回详情或上次保存返回的版本号，首次保存为空
  widgets?: AjDashboardWidgetVO[]
}

/** 大屏设计对象（对应源 ReportDashboardObjectDto） */
export interface AjDashboardObjectVO {
  reportCode?: string
  dashboard?: AjDashboardVO
  widgets?: AjDashboardWidgetVO[]
}

/** 组件取数请求（对应源 ChartDto） */
export interface AjDashboardChartReqVO {
  chartType?: string
  setCode: string
  contextData?: Record<string, any>
  chartProperties?: Record<string, string>
  timeLineFiled?: string
  particles?: string
  dataTimeFormat?: string
  timeLineFormat?: string
  timeUnit?: number
  startTime?: string
  endTime?: string
}

/** 取数结果：源 Controller 直接返回行数组；数据集服务统一入口返回 { total, data }，两种都兼容 */
// TODO @AI：有点怪？不是应该 pageresult 么？
export type AjDashboardDataRespVO = Record<string, any>[] | { total?: number; data: Record<string, any>[] }

/** 匿名分享访问的错误：携带后端错误码，便于调用方判断 */
// TODO @AI：匿名为什么在 dashbaord 里？share 相关的？
export class AjShareAccessError extends Error {
  code: string
  constructor(code: string | number, message: string) {
    super(message)
    this.name = 'AjShareAccessError'
    this.code = String(code)
  }
}

// ========== 管理端（需要登录） ==========

// 获得大屏设计（预览、设计器共用）
export const getDashboard = async (reportCode: string) => {
  return await request.get<AjDashboardObjectVO>({
    url: '/report/aj/dashboard/get',
    params: { reportCode }
  })
}

// 保存大屏设计（先删后插该报表的全部组件）
export const saveDashboard = async (data: AjDashboardObjectVO) => {
  return await request.post<number>({ url: '/report/aj/dashboard/save', data })
}

// 组件取数
export const getDashboardData = async (data: AjDashboardChartReqVO) => {
  return await request.post<AjDashboardDataRespVO>({
    url: '/report/aj/dashboard/get-data',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}

// 导出大屏（zip），返回 Blob
export const exportDashboard = async (params: { reportCode: string; showDataSet: number }) => {
  return await request.download<Blob>({ url: '/report/aj/dashboard/export', params })
}

// 导入大屏（zip），表单字段 reportCode、file
export const importDashboard = async (reportCode: string, file: File | Blob) => {
  const data = new FormData()
  data.append('reportCode', reportCode)
  data.append('file', file)
  return await request.upload({ url: '/report/aj/dashboard/import', data })
}

// ========== 匿名分享访问（请求头 Aj-Share-Token，不带登录令牌；遇到 401 不跳登录页） ==========

// TODO @AI：匿名为什么在 dashbaord 里？share 相关的？
/**
 * 匿名请求不走宿主的 axios 封装：宿主在 401 时会尝试刷新令牌或弹出重新登录，匿名分享页不应触发。
 * 成功时返回 data；失败时抛出 AjShareAccessError，不弹提示，由调用方决定如何展示。
 */
const shareRequest = async <T = any>(
  method: 'GET' | 'POST',
  url: string,
  shareToken: string,
  options: { params?: any; data?: any } = {}
): Promise<T> => {
  let body: any
  try {
    const res = await axios.request({
      method,
      url,
      baseURL: config.base_url,
      timeout: AJ_DATA_REQUEST_TIMEOUT,
      withCredentials: false,
      headers: { 'Aj-Share-Token': shareToken },
      params: options.params,
      data: options.data
    })
    body = res.data
  } catch (error: any) {
    // HTTP 层错误：优先使用后端 JSON 里的错误信息
    const respData = error?.response?.data
    const status = error?.response?.status
    throw new AjShareAccessError(
      respData?.code ?? status ?? 'NETWORK_ERROR',
      respData?.msg || (status === 401 ? '链接已失效' : error?.message || '请求失败')
    )
  }
  if (!body) {
    throw new AjShareAccessError('NO_RESPONSE', '请求没有返回值')
  }
  const code = body.code ?? config.result_code
  if (code !== 0 && code !== 200) {
    throw new AjShareAccessError(code, body.msg || '请求失败')
  }
  return body.data as T
}

// 匿名获得大屏设计
// TODO @AI：匿名为什么在 dashbaord 里？share 相关的？
export const getShareDashboard = async (shareToken: string) => {
  return await shareRequest<AjDashboardObjectVO>('GET', '/report/aj/share-access/dashboard', shareToken)
}

// 匿名组件取数
// TODO @AI：匿名为什么在 dashbaord 里？share 相关的？
export const getShareDashboardData = async (shareToken: string, data: AjDashboardChartReqVO) => {
  return await shareRequest<AjDashboardDataRespVO>(
    'POST',
    '/report/aj/share-access/dashboard-data',
    shareToken,
    { data }
  )
}
