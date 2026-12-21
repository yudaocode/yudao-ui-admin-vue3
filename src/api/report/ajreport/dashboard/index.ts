import type {
  AjReportCopyReqVO,
  AjReportPageReqVO,
  AjReportRespVO,
  AjReportSaveReqVO
} from '../report'
import request from '@/config/axios'

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'

/** 大屏组件的值：内容由设计器决定，后端按 JSON 原样存取 */
export interface AjDashboardWidgetValueVO {
  setup?: Record<string, any> // 组件配置
  data?: Record<string, any> // 数据绑定
  position?: Record<string, any> // 位置与尺寸
  collapse?: Record<string, any> // 折叠分组里的配置值
  [key: string]: any // 设计器自有的字段，原样保存
}

/** 大屏组件 */
export interface AjDashboardWidgetVO {
  type: string // 组件编码，如 widget-barchart
  value: AjDashboardWidgetValueVO // 组件的值
  options?: Record<string, any> // 组件的配置项定义
}

/** 大屏属性 */
export interface AjDashboardVO {
  title?: string // 标题
  width?: number // 宽度，单位：像素
  height?: number // 高度，单位：像素
  backgroundColor?: string // 背景色
  backgroundImageUrl?: string // 背景图地址
  presetLine?: string // 参考线
  refreshSeconds?: number // 自动刷新间隔，单位：秒
  fitMode?: number // 适配方式，见 AJ_DASHBOARD_FIT_MODE；为空时按等比居中
}

/** 大屏设计内容：保存请求的 content、详情的 content 都是它的 JSON 串，后端原样存取 */
export interface AjDashboardContentVO {
  dashboard: AjDashboardVO // 大屏属性
  widgets: AjDashboardWidgetVO[] // 组件列表
}

/** 大屏设计 Response VO（读设计、后台预览、匿名分享共用） */
export interface AjDashboardDesignRespVO {
  reportId?: number // 报表编号：报表不存在时为空，此时不能保存
  reportCode?: string // 报表编码
  version?: number // 报表版本号：报表存在时必返回，0 是合法值；报表不存在时为空
  content?: string // 设计内容 JSON 串（AjDashboardContentVO）；还没保存过设计时为空
}

/** 大屏保存设计 Request VO */
export interface AjDashboardDesignReqVO {
  reportId: number // 取自设计详情
  reportCode: string // 报表编码
  version: number // 取自设计详情或上次保存的返回值
  content: string // 设计内容 JSON 串（AjDashboardContentVO），由设计器生成
}

/** 大屏图表取数 Request VO */
export interface AjDashboardGetDataReqVO {
  chartType?: string // 图表类型
  setCode: string // 数据集编码
  reportCode?: string // 当前大屏编码：登录态取数必带，匿名分享不带
  contextData?: Record<string, any> // 查询参数
  chartProperties?: Record<string, string> // 图表属性：字段名 -> 属性，例如 xAxis-day
  timeLineFiled?: string // 时间轴字段，后端不接收
  particles?: string // 时间粒度，后端不接收
  dataTimeFormat?: string // 数据时间格式，后端不接收
  timeLineFormat?: string // 时间轴格式，后端不接收
  timeUnit?: number // 时间单位，后端不接收
  times?: number[] // 时间轴的时间区间 [起点, 终点]
  fieldMapping?: { field: string; alias: string }[] // 字段显示名映射：只在前端使用，不发给服务端
}

/** 取数结果：每行是字段名到值的映射 */
export type AjDashboardDataRespVO = Record<string, any>[]

/** 表格分页取数结果 */
export type AjDashboardDataPageRespVO = PageResult<Record<string, any>>

/** 查询大屏分页 */
export const getDashboardPage = async (params: AjReportPageReqVO) => {
  return await request.get<PageResult<AjReportRespVO>>({
    url: '/report/aj/dashboard/page',
    params
  })
}

/** 查询大屏：基本信息、可见范围，不含设计内容 */
export const getDashboard = async (id: number) => {
  return await request.get<AjReportRespVO | null>({
    url: '/report/aj/dashboard/get',
    params: { id }
  })
}

/** 新增大屏 */
export const createDashboard = async (data: AjReportSaveReqVO) => {
  return await request.post<number>({ url: '/report/aj/dashboard/create', data })
}

/** 更新大屏：必须带 version */
export const updateDashboard = async (data: AjReportSaveReqVO) => {
  return await request.put<boolean>({ url: '/report/aj/dashboard/update', data })
}

/** 删除大屏，同时撤销分享 */
export const deleteDashboard = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/dashboard/delete', params: { id } })
}

/** 复制大屏：分享不复制 */
export const copyDashboard = async (data: AjReportCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/dashboard/copy', data })
}

/** 查询大屏设计内容 */
export const getDashboardDesign = async (reportCode: string) => {
  return await request.get<AjDashboardDesignRespVO>({
    url: '/report/aj/dashboard/get-design',
    params: { reportCode }
  })
}

/** 保存大屏设计：返回新的版本号 */
export const designDashboard = async (data: AjDashboardDesignReqVO) => {
  return await request.put<number>({ url: '/report/aj/dashboard/design', data })
}

/** 查询大屏单个图层的数据：silent 为 true 时由调用方提示错误 */
export const getDashboardData = async (data: AjDashboardGetDataReqVO, silent = false) => {
  return await request.post<AjDashboardDataRespVO>({
    url: '/report/aj/dashboard/get-data',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
  })
}

/** 查询大屏表格组件的数据分页：contextData 带 pageNo、pageSize */
export const getDashboardDataPage = async (data: AjDashboardGetDataReqVO, silent = false) => {
  return await request.post<AjDashboardDataPageRespVO>({
    url: '/report/aj/dashboard/get-data-page',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT,
    silent
  })
}

/** 导出大屏 ZIP */
export const exportDashboard = async (params: { reportCode: string; showDataSet: number }) => {
  return await request.download<Blob>({ url: '/report/aj/dashboard/export', params })
}

/** 导入大屏 ZIP */
export const importDashboard = async (reportCode: string, file: File | Blob) => {
  const data = new FormData()
  data.append('reportCode', reportCode)
  data.append('file', file)
  return await request.upload({ url: '/report/aj/dashboard/import', data })
}
