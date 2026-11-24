import { computed, onBeforeUnmount, watch, type PropType, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { designerStore } from './linkage/store'
import { objToOne, queryEchartsData as queryData } from './widgetMixin'
import { originWidgetLinkageLogic, targetWidgetLinkageLogic } from './linkage/linkageLogic'

/**
 * 大屏渲染组件的公共骨架：widgetMixin.js 的组合式后继（V1 起，迁到 <script setup> 的组件使用；
 * 没迁的组件仍混入 widgetMixin，两者共用 widgetMixin.js 导出的取数和 objToOne）。
 *
 * 提供：拆开的 value（optionsSetup、optionsData、optionsStyle）、外层容器样式、全部联动配置、取数、
 * 动态数据的定时刷新（卸载时清理），以及联动源（含图表点击）、联动目标的注册。
 *
 * 联动逻辑（linkageLogic.js）原来直接读组件实例上的成员，这里按同样的名字组成一个对象交给它：
 * value、widgetIndex、optionsSetup、allComponentLinkage、hasLinkage，以及组件提供的 setOptionsData、setFormData。
 */

/** 两个壳（designer/components/WidgetShell.vue、viewer/WidgetView.vue）传给每个渲染组件的三个属性 */
export const widgetProps = {
  value: Object as PropType<Record<string, any>>,
  ispreview: Boolean,
  // 当前组件，在工作区变量widgetInWorkbench中的索引
  widgetIndex: {
    type: Number,
    default: 0
  }
}

/** 组件作为联动目标时，接收消息的两个方法（按需提供） */
interface WidgetLinkageHandlers {
  /** 收到联动消息：按参数映射改取数参数并刷新 */
  setOptionsData?: (e: any, paramsConfig: any[]) => void
  /** 按钮被配成联动目标时，登记要校验的参数 */
  setFormData?: (paramsConfig: any[]) => void
}

export const useWidget = (
  // 文本、表格等只作联动目标的组件原本就没有 widgetIndex 属性（只有联动源用到它），这里按可选接收
  props: { value?: Record<string, any>; ispreview: boolean; widgetIndex?: number },
  handlers: WidgetLinkageHandlers = {}
) => {
  const route = useRoute()

  const optionsSetup = computed(() => props.value!.setup || {}) // 配置
  const optionsData = computed(() => props.value!.data || {}) // 数据
  const optionsStyle = computed(() => props.value!.position || {}) // 坐标
  /** 外层容器样式，同 widgetMixin.js 的 styleObj（V3 图表族共用；背景等字段不同的组件各自定义） */
  const styleObj = computed(() => ({
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: optionsStyle.value.width + 'px',
    height: optionsStyle.value.height + 'px',
    left: optionsStyle.value.left + 'px',
    top: optionsStyle.value.top + 'px',
    background: optionsSetup.value.background
  }))
  /** 所有组件的联动配置 */
  const allComponentLinkage = computed<any[]>(
    () => designerStore.state.designer.allComponentLinkage
  )

  /** 交给 linkageLogic.js 的「组件实例」 */
  const linkageSelf = {
    get value() {
      return props.value
    },
    get widgetIndex() {
      return props.widgetIndex
    },
    get optionsSetup() {
      return optionsSetup.value
    },
    get allComponentLinkage() {
      return allComponentLinkage.value
    },
    hasLinkage: false,
    setOptionsData: handlers.setOptionsData,
    setFormData: handlers.setFormData,
    // 图表作联动源时用（见 registerChartLinkage）
    $refs: {} as Record<string, any>,
    $watch: watch
  }

  /** 联动-源组件：向配置的目标组件发送 currentData */
  const emitLinkage = (currentData) => {
    originWidgetLinkageLogic(linkageSelf, true, { currentData })
  }

  /**
   * 联动-源组件（图表，V3 起）：点击图表时向配置的目标发送。linkageLogic.js 的图表分支沿用原约定，
   * 读 $refs.myVChart.chart、用 $watch 等宿主 Echart 的实例就绪（未迁的柱、线、地图仍传 this），
   * 这里把模板引用 myVChart 和 watch 按这两个名字补给它。须在 onMounted 里调用，监听随组件卸载停止
   */
  const registerChartLinkage = (myVChart: Ref<any>) => {
    linkageSelf.$refs = {
      get myVChart() {
        return myVChart.value
      }
    }
    originWidgetLinkageLogic(linkageSelf)
  }

  /** 联动-目标组件：须在 setup 或 onMounted 里同步调用，监听随组件卸载移除 */
  const registerLinkageTarget = () => {
    targetWidgetLinkageLogic(linkageSelf)
  }

  /** 组件取数：并入当前页面的 URL 参数，失败时不返回（保留上一次的数据） */
  const queryEchartsData = (params) => queryData(params, route.query)

  // 动态数据的定时刷新；同一时刻只保留一个，卸载时清理
  let refreshTimer: ReturnType<typeof setInterval> | undefined
  const stopRefresh = () => {
    if (refreshTimer) {
      clearInterval(refreshTimer)
      refreshTimer = undefined
    }
  }
  const startRefresh = (fn: () => void, refreshTime: number) => {
    stopRefresh()
    refreshTimer = setInterval(fn, refreshTime)
  }
  onBeforeUnmount(stopRefresh)

  /**
   * 联动目标收到消息：按参数映射把源组件的值写进取数参数 contextData（只写已有的键），返回 dynamicData。
   * 文本、滚动文本、表格、日历、监控视频原来各写一份同样的逻辑（V2 起共用；V1 的下拉框、按钮规则不同，各自保留）
   */
  const mapLinkageParams = (e, paramsConfig) => {
    const data = optionsData.value
    data.dynamicData = data.dynamicData || {} // 兼容 dynamicData undefined
    const dynamicData = data.dynamicData
    if (e && data.dataType !== 'staticData' && Object.keys(dynamicData.contextData).length) {
      const keyArr = Object.keys(dynamicData.contextData)
      paramsConfig.forEach((conf) => {
        if (keyArr.includes(conf.targetKey)) {
          dynamicData.contextData[conf.targetKey] = e[conf.originKey]
        }
      })
    }
    return dynamicData
  }

  /** 动态数据：立即取一次；预览时再按 refreshTime 定时刷新（设计器里只取一次） */
  const loadDynamicData = (params, refreshTime, onData: (res: any) => void) => {
    if (!params) return
    const fetchData = () => queryEchartsData(params).then(onData)
    fetchData()
    if (props.ispreview) {
      startRefresh(fetchData, refreshTime)
    }
  }

  return {
    optionsSetup,
    optionsData,
    optionsStyle,
    styleObj,
    allComponentLinkage,
    emitLinkage,
    registerChartLinkage,
    registerLinkageTarget,
    queryEchartsData,
    objToOne,
    startRefresh,
    stopRefresh,
    mapLinkageParams,
    loadDynamicData
  }
}
