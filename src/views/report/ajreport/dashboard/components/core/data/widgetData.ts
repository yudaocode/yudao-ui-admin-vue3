/**
 * 源全局 mixin（AJU/mixins/common.js、queryform.js）里大屏设计器用到的部分。
 * 方法体由 output/ajreport-p1/tools/gen-widget-mixin.mjs 从源文件按方法名抽取，仅做：
 * 去掉调试 console.log、`toString.call` 改 `Object.prototype.toString.call`。
 * 通用工具已收敛（R4）：深拷贝用 lodash-es 的 cloneDeep，类型判断用 @/utils/is 或 Array.isArray，
 * 无人调用的方法已删。W3：图表数据整形抽成 charts/chartData.ts 的纯函数；设计器入口用的 bodyWidth、bodyHeight、
 * getDomTopLeftById 挪回设计器。V1：取数和 objToOne 改成本文件导出的纯函数。
 * T3：由 widgetMixin.js 改名为 data/widgetData.ts，删掉已无组件混入的默认导出（styleObj、allComponentLinkage 由
 * widgets/useWidget.ts 提供）；只导出组件取数 queryEchartsData（含 URL 参数并入）和 objToOne。
 */
// TODO @AI：这个需要优化下么？感觉是一系列 utils？？？抽到 aj utils 里？DONE：通用工具改用 lodash-es（cloneDeep、uniq）、@/utils/is（isEmpty、isObject）和 Array.isArray，调用方直接引入；无人调用的 parseString、isBlank、mergeObject、url 编解码等已删。剩下的取数、图表数据转换、objToOne、setGroupBy 是大屏私有逻辑，不上移成公共 utils；图表数据转换（含 setGroupBy）已在 W3 抽成同目录 chartData.js 的纯函数
import { cloneDeep } from 'lodash-es'
import type { LocationQuery } from 'vue-router'
import type { AjDashboardChartReqVO, AjDashboardDataRespVO } from '@/api/report/ajreport/dashboard'
import { getDashboardData } from '@/views/report/ajreport/dashboard/components/core/data/api'
import { analysisChartsData } from '@/views/report/ajreport/dashboard/components/core/charts/chartData'

/** 图表数据整形后的结果：结构由 chartType 决定，各组件按自己的类型读取 */
export type ChartData = ReturnType<typeof analysisChartsData>

/** 把按分组嵌套的配置展平成一层（数组当作值，不展开） */
// TODO @AI：这个适合放到全局的 utils 么？CANCEL：只有大屏组件用它展平分组嵌套的组件配置（useWidget 和 texts、form 下的组件），宿主其他模块没有这种需求；
//  它丢掉父级路径、同名叶子后者覆盖前者、null 值直接丢弃，src/utils 和 lodash-es 都没有行为完全相同的函数，留在原地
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
// TODO @AI：这个适合放到全局的 utils 么？CANCEL：只服务下面 toEchartsDataQueryParams 的「[setCode].参数名」URL 参数约定，是大屏私有规则；
//  src/utils 没有等价函数，单独上移成全局 utils 没有其他调用方，留在原地
const isIncludePoints = (query: LocationQuery) => {
  return Object.keys(query).some((item) => item.indexOf('.') > -1)
}

/**
 * 将url参数解析到图表参数中
 * 1. tenantCode=aaa
 * 2. [setCode].tenantCode=aaa
 * 判断是否有点(.)
 *  a. 没有 -> 把所有的参数全部给插入contextData
 *  b. 有 ->   点前缀的值去匹配相同的值再把对应的值插入contextData
 *
 * @param query 当前页面路由的 query
 */
const toEchartsDataQueryParams = (params: AjDashboardChartReqVO, query: LocationQuery) => {
  const queryParams = cloneDeep(params)
  if (!isIncludePoints(query)) {
    queryParams.contextData = { ...queryParams.contextData, ...query }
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
 * 取数失败时不 resolve：宿主请求封装已提示，匿名分享由分享页处理，组件保留上一次的数据
 * @param query 当前页面路由的 query，按 toEchartsDataQueryParams 并入取数参数
 */
export const queryEchartsData = (params: AjDashboardChartReqVO, query: LocationQuery) => {
  const queryParams = toEchartsDataQueryParams(params, query)
  return new Promise<ChartData>(async (resolve) => {
    let data: AjDashboardDataRespVO
    try {
      data = await getDashboardData(queryParams)
    } catch {
      return
    }
    const analysisData = analysisChartsData(params, data || [])
    resolve(analysisData)
  })
}

// TODO @AI：注释？vue3 后，还需要这么写么？DONE：不需要了。T3 删掉这里的默认导出（Options API 的 mixin：styleObj、allComponentLinkage 两个计算属性和 4 个转调方法），已没有组件混入它；组件经 widgets/useWidget.ts 取得同样的 styleObj、allComponentLinkage、queryEchartsData，或直接导入 objToOne
