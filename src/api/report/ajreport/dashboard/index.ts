import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'
import type { AjReportCopyReqVO, AjReportPageReqVO, AjReportVO } from '../report'

/** 大屏组件的值：内容由设计器决定，后端按 JSON 原样存取 */
export interface AjDashboardWidgetValueVO {
  setup?: Record<string, any>
  data?: Record<string, any>
  position?: Record<string, any>
  collapse?: Record<string, any>
  [key: string]: any // 设计器自有的字段，原样保存
}

/** 大屏组件 */
export interface AjDashboardWidgetVO {
  type: string // 组件编码，如 widget-barchart
  value: AjDashboardWidgetValueVO
  options?: Record<string, any>
}

/** 大屏属性 */
export interface AjDashboardVO {
  title?: string
  width?: number
  height?: number
  backgroundColor?: string
  backgroundImageUrl?: string
  presetLine?: string
  refreshSeconds?: number
  fitMode?: number // 适配方式，见 AJ_DASHBOARD_FIT_MODE；读到为空（旧数据）时查看器按等比居中，保存时设计器显式带上
}

/** 大屏设计内容：保存请求的 content、详情的 content 都是它的 JSON 串，后端原样存取 */
export interface AjDashboardContentVO {
  dashboard: AjDashboardVO
  widgets: AjDashboardWidgetVO[]
}

/** 大屏设计详情（读设计、后台预览、匿名分享共用） */
export interface AjDashboardDesignRespVO {
  reportId?: number // 报表编号：报表不存在时为空，此时不能保存
  reportCode?: string
  version?: number // 报表版本号：报表存在时必返回，0 是合法值；报表不存在时为空
  content?: string // 设计内容 JSON 串（AjDashboardContentVO），用 parseDashboardContent 解析；还没保存过设计时为空
}

/** 保存大屏设计请求 */
export interface AjDashboardDesignReqVO {
  reportId: number // 取自设计详情
  reportCode: string
  version: number // 取自设计详情或上次保存的返回值
  content: string // 设计内容 JSON 串（AjDashboardContentVO），由设计器生成，后端原样保存
}

/** 组件取数请求 */
export interface AjDashboardGetDataReqVO {
  chartType?: string
  setCode: string
  reportCode?: string // 当前大屏编码：登录态取数必带，匿名分享不带
  contextData?: Record<string, any>
  chartProperties?: Record<string, string>
  timeLineFiled?: string
  particles?: string
  dataTimeFormat?: string
  timeLineFormat?: string
  timeUnit?: number
  times?: number[] // 时间轴的时间区间 [起点, 终点]；时间筛选器联动的起止时间在 contextData 里
  fieldMapping?: { field: string; alias: string }[] // 字段显示名映射：只在前端使用，不发给服务端
}

/** 取数结果：每行是字段名到值的映射 */
export type AjDashboardDataRespVO = Record<string, any>[]

/** 表格分页取数结果 */
export type AjDashboardDataPageRespVO = PageResult<AjDashboardDataRespVO>

// 查询大屏分页
export const getDashboardPage = async (params: AjReportPageReqVO) => {
  return await request.get<PageResult<AjReportVO[]>>({
    url: '/report/aj/dashboard/page',
    params
  })
}

// 查询大屏详情：基本信息、可见范围，不含设计内容
export const getDashboard = async (id: number) => {
  return await request.get<AjReportVO>({ url: '/report/aj/dashboard/get', params: { id } })
}

// 新增大屏
export const createDashboard = async (data: AjReportVO) => {
  return await request.post<number>({ url: '/report/aj/dashboard/create', data })
}

// 修改大屏：必须带 version
export const updateDashboard = async (data: AjReportVO) => {
  return await request.put<boolean>({ url: '/report/aj/dashboard/update', data })
}

// 删除大屏：同时撤销它的分享
export const deleteDashboard = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/dashboard/delete?id=' + id })
}

// 复制大屏：分享不复制
export const copyDashboard = async (data: AjReportCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/dashboard/copy', data })
}

// 获得大屏设计内容：报表不存在时返回空对象
export const getDashboardDesign = async (reportCode: string) => {
  return await request.get<AjDashboardDesignRespVO>({
    url: '/report/aj/dashboard/get-design',
    params: { reportCode }
  })
}

// 保存大屏设计：返回新的版本号
export const designDashboard = async (data: AjDashboardDesignReqVO) => {
  return await request.put<number>({ url: '/report/aj/dashboard/design', data })
}

// 组件取数：silent 为 true 时由调用方提示错误
export const getDashboardData = async (data: AjDashboardGetDataReqVO, silent = false) => {
  return await request.post<AjDashboardDataRespVO>({
    url: '/report/aj/dashboard/get-data',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
  })
}

// 表格分页取数：contextData 带 pageNo、pageSize
export const getDashboardDataPage = async (data: AjDashboardGetDataReqVO, silent = false) => {
  return await request.post<AjDashboardDataPageRespVO>({
    url: '/report/aj/dashboard/get-data-page',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
  })
}

// 导出大屏 zip
export const exportDashboard = async (params: { reportCode: string; showDataSet: number }) => {
  return await request.download<Blob>({ url: '/report/aj/dashboard/export', params })
}

// 导入大屏 zip
export const importDashboard = async (reportCode: string, file: File | Blob) => {
  const data = new FormData()
  data.append('reportCode', reportCode)
  data.append('file', file)
  return await request.upload({ url: '/report/aj/dashboard/import', data })
}
