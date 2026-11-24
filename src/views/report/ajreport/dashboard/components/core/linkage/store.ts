/**
 * 大屏组件之间的联动配置：替代源 store/modules/designer.js（Vuex 模块）。
 * linkageState.allComponentLinkage 为响应式；查看器加载大屏时按组件逐个 setComponentLinkage，设计器、查看器卸载时 resetLinkage。
 */
// TODO @AI：需要优化下代码么？DONE：T3 改为 TS，Vuex 式的 designerStore.commit('SET_ALL_COMPONENT_LINKAGE') / reset() 换成普通的 linkageState、setComponentLinkage、resetLinkage；切分 widgetValue、异常兜底、按下标写入的逻辑原样保留
import { reactive } from 'vue'

/** 联动参数映射：源组件的 originKey -> 目标组件取数参数的 targetKey（组件 setup.componentLinkage 里保存的结构） */
export interface LinkageParam {
  originKey: string
  targetKey: string
}

/** 组件 setup.componentLinkage 里保存的一条联动：widgetValue 形如「目标 widgetId-$-目标名称-$-目标下标」 */
export interface SavedLinkage {
  widgetValue: string
  paramsConfig: LinkageParam[]
}

/** 一条联动关系 */
export interface LinkageTarget {
  originId: string
  targetId: string
  targetName: string
  paramsConfig: LinkageParam[]
}

/** 一个源组件的全部联动（按组件在大屏中的下标存放） */
export interface ComponentLinkage {
  index: number
  widgetId: string
  linkageArr: LinkageTarget[]
}

export const linkageState = reactive({
  allComponentLinkage: [] as ComponentLinkage[] // 所有组件之间的联动配置
})

/** 登记一个源组件的联动配置 */
export const setComponentLinkage = (params: {
  index?: number
  widgetId?: string
  linkageArr: SavedLinkage[]
}) => {
  const { index = -1, widgetId = '' } = params
  let linkageArr: LinkageTarget[]
  try {
    linkageArr = params.linkageArr.map((item) => {
      const arr = item.widgetValue.split('-$-')
      return {
        originId: widgetId,
        targetId: arr[0],
        targetName: arr[1],
        paramsConfig: item.paramsConfig
      }
    })
  } catch {
    linkageArr = [] // 兼容异常错误导致页面加载不出来
  }
  linkageState.allComponentLinkage[index] = {
    index: +index,
    widgetId,
    linkageArr
  }
}

/** 清空联动配置（设计器、查看器卸载时调用，避免串到下一次进入） */
export const resetLinkage = () => {
  linkageState.allComponentLinkage = []
}
