/**
 * 设计器公用变量：替代源 store/modules/designer.js（Vuex 模块）。
 * designerStore.state.designer.allComponentLinkage 为响应式；
 * designerStore.commit(type, payload) 实现 SET_ALL_COMPONENT_LINKAGE。
 */
// TODO @AI：需要优化下代码么？
import { reactive } from 'vue'

const state = reactive({
  designer: {
    allComponentLinkage: [] // 所有组件之间的联动配置
  }
})

const mutations = {
  SET_ALL_COMPONENT_LINKAGE: (designerState, params) => {
    let { index = -1, widgetId = '', linkageArr } = params
    try {
      linkageArr = linkageArr.map((item) => {
        const arr = item.widgetValue.split('-$-')
        return {
          originId: widgetId,
          targetId: arr[0],
          targetName: arr[1],
          paramsConfig: item.paramsConfig
        }
      })
    } catch (error) {
      linkageArr = [] // 兼容异常错误导致页面加载不出来
    }
    designerState.allComponentLinkage[index] = {
      index: +index,
      widgetId,
      linkageArr
    }
  }
}

export const designerStore = {
  state,
  commit(type, payload) {
    const mutation = mutations[type]
    if (!mutation) {
      console.warn('[designerStore] 未知的 mutation：' + type)
      return
    }
    mutation(state.designer, payload)
  },
  /** 清空联动配置（设计器、查看器卸载时调用，避免串到下一次进入） */
  reset() {
    state.designer.allComponentLinkage = []
  }
}

export default designerStore
