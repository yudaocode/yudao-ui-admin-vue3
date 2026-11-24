import request from '@/config/axios'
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
export type AjDashboardDataRespVO =
  Record<string, any>[] | { total?: number; data: Record<string, any>[] }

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
