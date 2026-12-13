/**
 * 大屏组件的取数与配置展平：导出组件取数 queryEchartsData、表格分页取数 queryEchartsDataPage（均含 URL 参数并入）和 objToOne。
 * 图表数据整形在 charts/chartData.ts，styleObj、allComponentLinkage 由 widgets/useWidget.ts 提供。
 */
import { omit } from 'lodash-es'
import { cloneDeep } from '@/utils'
import type { LocationQuery } from 'vue-router'
import type {
  AjDashboardGetDataReqVO,
  AjDashboardDataPageRespVO,
  AjDashboardDataRespVO
} from '@/api/report/ajreport/dashboard'
import { AJ_DASHBOARD_FIT_QUERY } from '@/views/report/ajreport/utils/constants'
import {
  getDashboardData,
  getDashboardDataPage,
  getDataAccessScope
} from '@/views/report/ajreport/dashboard/components/core/data/share-access'
import { analysisChartsData } from '@/views/report/ajreport/dashboard/components/core/charts/chart-data'
import {
  applyFieldMapping,
  renameChartData,
  resolveFieldRename
} from '@/views/report/ajreport/dashboard/components/core/data/field-mapping'

/** 图表数据整形后的结果：结构由 chartType 决定，各组件按自己的类型读取 */
export type ChartData = ReturnType<typeof analysisChartsData>

/** 把按分组嵌套的配置展平成一层（数组当作值，不展开） */
export const objToOne = (obj: Record<string, any> | null | undefined): Record<string, any> => {
  const tmpData: Record<string, any> = {}
  for (const index in obj) {
    if (typeof obj[index] == 'object' && !Array.isArray(obj[index])) {
      Object.assign(tmpData, objToOne(obj[index])) // 这里使用对象合并
    } else {
      tmpData[index] = obj[index]
    }
  }
  return tmpData
}

/** 判断对象是否包含点 */
const isIncludePoints = (query: LocationQuery) => {
  return Object.keys(query).some((item) => item.indexOf('.') > -1)
}

/**
 * 将url参数解析到图表参数中
 * 1. tenantCode=aaa
 * 2. [setCode].tenantCode=aaa
 * 判断是否有点(.)
 *  a. 没有 -> 把所有的参数全部给插入contextData（查看器的缩放参数 ajDashboardFit 除外，它不是取数参数）
 *  b. 有 ->   点前缀的值去匹配相同的值再把对应的值插入contextData
 *
 * URL 参数只作初始值：linkedKeys 里的参数（已被联动写过，见 useWidget）并入 URL 参数后再换回取数参数里的值，以联动为准
 *
 * @param query 当前页面路由的 query
 * @param linkedKeys 已被联动写过的参数名
 */
const toEchartsDataQueryParams = (
  params: AjDashboardGetDataReqVO,
  query: LocationQuery,
  linkedKeys?: ReadonlySet<string>
) => {
  const queryParams = cloneDeep(params)
  if (!isIncludePoints(query)) {
    queryParams.contextData = { ...queryParams.contextData, ...omit(query, AJ_DASHBOARD_FIT_QUERY) }
  } else {
    Object.keys(query).forEach((item) => {
      if (item.indexOf('.') > -1) {
        const obj: Record<string, unknown> = {}
        const key1 = item.split('.')[0]
        const key2 = item.split('.')[1]
        obj[key2] = query[item]
        if (queryParams.setCode == key1) {
          queryParams.contextData = { ...queryParams.contextData, ...obj }
        }
      }
    })
  }
  linkedKeys?.forEach((key) => {
    if (params.contextData && key in params.contextData) {
      queryParams.contextData![key] = params.contextData[key]
    }
  })
  return queryParams
}

// 进行中的取数：键为访问身份、大屏编码和完整的取数参数（数据集、参数、字段用途、图表类型等，即发给服务端的请求体）。
// 请求结束（成功或失败）即移除，只合并同时发出的相同请求，不缓存结果：之后的刷新、联动、失败重试都会重新取数
const pendingDataRequests = new Map<string, Promise<AjDashboardDataRespVO>>()

/** 取数：同一访问身份下，相同大屏、相同请求体的取数在进行中时共用这一次请求 */
const getSharedDashboardData = (queryParams: AjDashboardGetDataReqVO, reportCode?: string) => {
  // contextData 是按参数名取值的参数表，键的先后不影响服务端：键按名称排序后再比较，值（含数组的顺序）原样。
  // 字段用途 chartProperties 等其余部分按原顺序比较：字段顺序决定系列顺序
  const contextData = queryParams.contextData
  const sortedContextData =
    contextData &&
    Object.keys(contextData)
      .sort()
      .reduce<Record<string, any>>((result, name) => {
        result[name] = contextData[name]
        return result
      }, {})
  const key = JSON.stringify([
    getDataAccessScope(),
    reportCode || '',
    { ...queryParams, contextData: sortedContextData }
  ])
  let pending = pendingDataRequests.get(key)
  if (!pending) {
    pending = getDashboardData(queryParams, reportCode).finally(() => {
      pendingDataRequests.delete(key)
    })
    pendingDataRequests.set(key, pending)
  }
  return pending
}

/**
 * 查询echarts 数据
 *
 * 取数失败时不 resolve：管理端按大屏合并提示（shareAccess.ts），匿名分享由分享页处理，组件保留上一次的数据。
 * 同时发出的相同请求只发一次（见 getSharedDashboardData），每个组件拿到各自的数据副本再按自己的配置整形
 * @param query 当前页面路由的 query，按 toEchartsDataQueryParams 并入取数参数
 * @param linkedKeys 已被联动写过的参数名：这些参数不被 URL 里的同名参数覆盖
 * @param reportCode 当前这张大屏的编码：登录态取数请求体必须带（匿名分享不带），也用于合并提示；
 *                   不传时退回路由 query 里的 reportCode
 */
export const queryEchartsData = (
  params: AjDashboardGetDataReqVO,
  query: LocationQuery,
  linkedKeys?: ReadonlySet<string>,
  reportCode?: string
) => {
  // 组件级字段映射只在前端生效（见 data/fieldMapping.ts）：不发给服务端，也不参与合并在途请求，
  // 同一数据集、同样参数的两个组件各自改名时仍只取一次数
  const { fieldMapping, ...requestParams } = params
  const queryParams = toEchartsDataQueryParams(requestParams, query, linkedKeys)
  return new Promise<ChartData>(async (resolve) => {
    let data: AjDashboardDataRespVO
    try {
      data = await getSharedDashboardData(
        queryParams,
        reportCode || (query.reportCode as string | undefined)
      )
    } catch {
      return
    }
    // 共用的结果复制一份：表格等组件直接使用行数据，不能让一个组件的修改影响其他组件
    // 先按原字段名整形（顺序与没有映射时相同），再只把显示的名字换成显示名
    const rows = cloneDeep(data || [])
    const rename = resolveFieldRename(rows, params.chartProperties, fieldMapping)
    const analysisData = analysisChartsData(requestParams, rows)
    resolve(renameChartData(params.chartType, analysisData, rename))
  })
}

/**
 * 表格分页取数：URL 参数同 queryEchartsData 并入，之后再写入页码、每页行数（URL 里的同名参数不覆盖分页）。
 * 行数据不整形、不合并在途请求。失败时原样 reject（管理端已按 shareAccess.ts 提示），
 * 由表格保留已显示的页并显示失败原因：匿名分享没有统一提示，业务错误不能在这里吞掉
 */
export const queryEchartsDataPage = async (
  params: AjDashboardGetDataReqVO,
  query: LocationQuery,
  pageNo: number,
  pageSize: number,
  linkedKeys?: ReadonlySet<string>,
  reportCode?: string // 同 queryEchartsData
): Promise<AjDashboardDataPageRespVO> => {
  const { fieldMapping, ...requestParams } = params // 字段映射不发给服务端，见 queryEchartsData
  const queryParams = toEchartsDataQueryParams(requestParams, query, linkedKeys)
  queryParams.contextData = { ...queryParams.contextData, pageNo, pageSize }
  const data = await getDashboardDataPage(
    queryParams,
    reportCode || (query.reportCode as string | undefined)
  )
  const list = Array.isArray(data?.list) ? data.list : []
  return {
    list: applyFieldMapping(list, params.chartProperties, fieldMapping).rows,
    total: Number(data?.total) || 0
  }
}
