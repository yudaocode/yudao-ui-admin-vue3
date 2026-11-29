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
  fitMode?: number // 适配方式：1 等比居中、2 定宽滚动、3 定高滚动、4 拉伸铺满、5 宽度自适应，见 AJ_DASHBOARD_FIT_MODE；新建时为空按库里默认 1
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
  /** 组件级字段映射（原字段名 → 显示名），只在前端改名、不发给服务端，见 dashboard/components/core/data/fieldMapping.ts */
  fieldMapping?: { field: string; alias: string }[]
}

/** 取数结果：数据集返回的行数组，每行是 字段名 → 值 */
export type AjDashboardDataRespVO = Record<string, any>[]

/** 表格分页取数结果：当前页的行和满足条件的全部行数 */
export type AjDashboardDataPageRespVO = PageResult<Record<string, any>>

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

// 组件取数；silent 为 true 时失败不由宿主提示，由调用方提示
export const getDashboardData = async (data: AjDashboardChartReqVO, silent = false) => {
  return await request.post<AjDashboardDataRespVO>({
    url: '/report/aj/dashboard/get-data',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
  })
}

// 表格分页取数：contextData 带 pageNo、pageSize，只支持表格；silent 同 getDashboardData
export const getDashboardDataPage = async (data: AjDashboardChartReqVO, silent = false) => {
  return await request.post<AjDashboardDataPageRespVO>({
    url: '/report/aj/dashboard/get-data-page',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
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
