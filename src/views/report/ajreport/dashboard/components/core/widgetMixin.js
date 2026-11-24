/**
 * 源全局 mixin（AJU/mixins/common.js、queryform.js）里大屏设计器用到的部分。
 * 源是全局混入；目标里凡是调用了这些方法的组件，显式 `mixins: [widgetMixin]`。
 * 方法体由 output/ajreport-p1/tools/gen-widget-mixin.mjs 从源文件按方法名抽取，仅做：
 * 去掉调试 console.log、`toString.call` 改 `Object.prototype.toString.call`。
 * 通用工具已收敛（R4）：深拷贝用 lodash-es 的 cloneDeep，类型判断用 @/utils/is 或 Array.isArray，
 * 无人调用的方法已删。W3：图表数据整形抽成 chartData.js 的纯函数；设计器入口用的 bodyWidth、bodyHeight、
 * getDomTopLeftById 挪回设计器，设计器不再混入本文件；组件里逐字相同的 styleObj、allComponentLinkage 上移到这里。
 * 现在只留组件取数（含 URL 参数并入）、objToOne 和这两个计算属性。
 * V1：取数和 objToOne 改成本文件导出的纯函数，下面的同名方法直接调用它们；迁到 <script setup> 的组件经 useWidget.ts 使用同一份实现。
 */
// TODO @AI：这个需要优化下么？感觉是一系列 utils？？？抽到 aj utils 里？DONE：通用工具改用 lodash-es（cloneDeep、uniq）、@/utils/is（isEmpty、isObject）和 Array.isArray，调用方直接引入；无人调用的 parseString、isBlank、mergeObject、url 编解码等已删。剩下的取数、图表数据转换、objToOne、setGroupBy 是大屏私有逻辑，不上移成公共 utils；图表数据转换（含 setGroupBy）已在 W3 抽成同目录 chartData.js 的纯函数
import { cloneDeep } from 'lodash-es'
import { getDashboardData } from '@/views/report/ajreport/dashboard/components/core/api'
import { designerStore } from '@/views/report/ajreport/dashboard/components/core/linkage/store'
import { analysisChartsData } from '@/views/report/ajreport/dashboard/components/core/chartData'

/** 把按分组嵌套的配置展平成一层（数组当作值，不展开） */
// TODO @AI：这个适合放到全局的 utils 么？CANCEL：只有大屏组件用它展平分组嵌套的组件配置（useWidget 和 texts、form 下的组件），宿主其他模块没有这种需求；
//  它丢掉父级路径、同名叶子后者覆盖前者、null 值直接丢弃，src/utils 和 lodash-es 都没有行为完全相同的函数，留在原地
export const objToOne = (obj) => {
  const tmpData = {}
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
export const isIncludePoints = (query) => {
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
export const toEchartsDataQueryParams = (params, query) => {
  const queryParams = cloneDeep(params)
  if (!isIncludePoints(query)) {
    queryParams.contextData = { ...queryParams.contextData, ...query }
  } else {
    Object.keys(query).forEach((item) => {
      if (item.indexOf('.') > -1) {
        const obj = {}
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
export const queryEchartsData = (params, query) => {
  const queryParams = toEchartsDataQueryParams(params, query)
  return new Promise(async (resolve) => {
    let data
    try {
      data = await getDashboardData(queryParams)
    } catch {
      return
    }
    const analysisData = analysisChartsData(params, data || [])
    resolve(analysisData)
  })
}

// TODO @AI：注释？vue3 后，还需要这么写么？
export default {
  computed: {
    // 组件外层容器的定位和尺寸。只有这一种写法的组件共用这里；
    // 背景色字段不同或按 optionsPosition 取位置的组件，各自定义的 styleObj 会覆盖这里
    styleObj() {
      return {
        position: this.ispreview ? 'absolute' : 'static',
        width: this.optionsStyle.width + 'px',
        height: this.optionsStyle.height + 'px',
        left: this.optionsStyle.left + 'px',
        top: this.optionsStyle.top + 'px',
        background: this.optionsSetup.background
      }
    },
    // 所有组件的联动配置（linkageLogic.js 通过组件实例读取）
    allComponentLinkage() {
      return designerStore.state.designer.allComponentLinkage
    }
  },
  methods: {
    objToOne(obj) {
      return objToOne(obj)
    },
    queryEchartsData(params) {
      return queryEchartsData(params, this.$route.query)
    },
    toEchartsDataQueryParams(params) {
      return toEchartsDataQueryParams(params, this.$route.query)
    },
    isIncludePoints(query) {
      return isIncludePoints(query)
    }
  }
}
