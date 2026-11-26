/**
 * 大屏组件的取数与配置展平：导出组件取数 queryEchartsData（含 URL 参数并入）和 objToOne。
 * 图表数据整形在 charts/chartData.ts，styleObj、allComponentLinkage 由 widgets/useWidget.ts 提供。
 */
import { cloneDeep, omit } from 'lodash-es'
import type { LocationQuery } from 'vue-router'
import type { AjDashboardChartReqVO, AjDashboardDataRespVO } from '@/api/report/ajreport/dashboard'
import { AJ_DASHBOARD_FIT_QUERY } from '@/views/report/ajreport/utils/constants'
import { getDashboardData } from '@/views/report/ajreport/dashboard/components/core/data/shareAccess'
import { analysisChartsData } from '@/views/report/ajreport/dashboard/components/core/charts/chartData'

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
 * @param query 当前页面路由的 query
 */
const toEchartsDataQueryParams = (params: AjDashboardChartReqVO, query: LocationQuery) => {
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
  return queryParams
}

/**
 * 查询echarts 数据
 *
 * 取数失败时不 resolve：管理端按大屏合并提示（shareAccess.ts），匿名分享由分享页处理，组件保留上一次的数据
 * @param query 当前页面路由的 query，按 toEchartsDataQueryParams 并入取数参数；其中的 reportCode 用于合并提示
 */
export const queryEchartsData = (params: AjDashboardChartReqVO, query: LocationQuery) => {
  const queryParams = toEchartsDataQueryParams(params, query)
  return new Promise<ChartData>(async (resolve) => {
    let data: AjDashboardDataRespVO
    try {
      data = await getDashboardData(queryParams, query.reportCode as string | undefined)
    } catch {
      return
    }
    const analysisData = analysisChartsData(params, data || [])
    resolve(analysisData)
  })
}