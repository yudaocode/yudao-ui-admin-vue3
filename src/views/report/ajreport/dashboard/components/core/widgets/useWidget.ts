import { computed, onBeforeUnmount, watch, type PropType, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import type { ECharts } from 'echarts'
import type { AjDashboardChartReqVO } from '@/api/report/ajreport/dashboard'
import { linkageState, type ComponentLinkage, type LinkageParam } from '../linkage/store'
import { objToOne, queryEchartsData as queryData } from '../data/widgetData'
import {
  listenLinkageMessage,
  sendChartLinkageMessage,
  sendLinkageMessage,
  type LinkageMessage,
  type LinkageTargetHandlers
} from '../linkage/linkageLogic'

/**
 * 大屏渲染组件的公共骨架：源 mixin 的组合式后继（V1 起；T3 起渲染组件全部经这里，取数和 objToOne 来自 data/widgetData.ts）。
 *
 * 提供：拆开的 value（optionsSetup、optionsData、optionsStyle）、外层容器样式、全部联动配置、取数、
 * 动态数据的定时刷新（卸载时清理），以及联动源（含图表点击）、联动目标的注册。
 *
 * 联动的发送、监听在 linkage/linkageLogic.ts，这里按调用时的 props 和联动配置显式传参。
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

export const useWidget = (
  // 文本、表格等只作联动目标的组件原本就没有 widgetIndex 属性（只有联动源用到它），这里按可选接收
  props: { value?: Record<string, any>; ispreview: boolean; widgetIndex?: number },
  handlers: LinkageTargetHandlers = {}
) => {
  const route = useRoute()

  const optionsSetup = computed(() => props.value!.setup || {}) // 配置
  const optionsData = computed(() => props.value!.data || {}) // 数据
  const optionsStyle = computed(() => props.value!.position || {}) // 坐标
  /** 外层容器样式（源 mixin 的 styleObj；V3 图表族共用，背景等字段不同的组件各自定义） */
  const styleObj = computed(() => ({
    position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
    width: optionsStyle.value.width + 'px',
    height: optionsStyle.value.height + 'px',
    left: optionsStyle.value.left + 'px',
    top: optionsStyle.value.top + 'px',
    background: optionsSetup.value.background
  }))
  /** 所有组件的联动配置 */
  const allComponentLinkage = computed<ComponentLinkage[]>(() => linkageState.allComponentLinkage)

  /** 本组件保存了联动配置（setup.componentLinkage）才作联动源 */
  const hasLinkageConfig = () =>
    !!(optionsSetup.value.componentLinkage && optionsSetup.value.componentLinkage.length)
  /** 本组件的联动目标：发送时按组件下标现取 */
  const getLinkageTargets = () => allComponentLinkage.value[props.widgetIndex!].linkageArr

  /** 联动-源组件：向配置的目标组件发送 currentData */
  const emitLinkage = (currentData: LinkageMessage) => {
    if (hasLinkageConfig()) {
      sendLinkageMessage(getLinkageTargets(), currentData)
    }
  }

  /**
   * 联动-源组件（图表）：宿主 Echart 的实例就绪后绑定点击，点击时向配置的目标发送。
   * 实例异步创建、词云等还会重建实例（旧实例由 Echart 销毁），所以每个新实例绑定一次；卸载后为 null。
   * 须在 onMounted 里调用，监听随组件卸载停止
   */
  const registerChartLinkage = (chartRef: Ref<{ chart?: ECharts | null } | null | undefined>) => {
    if (!hasLinkageConfig()) return
    watch(
      () => chartRef.value && chartRef.value.chart,
      (chart) =>
        chart &&
        chart.on('click', (params) =>
          sendChartLinkageMessage(getLinkageTargets(), props.value!.widgetCode, params)
        ),
      { immediate: true }
    )
  }

  /** 联动-目标组件：须在 setup 或 onMounted 里同步调用，监听随组件卸载移除 */
  const registerLinkageTarget = () => {
    listenLinkageMessage(props.value!.setup, allComponentLinkage.value, handlers)
  }

  /** 组件取数：并入当前页面的 URL 参数，失败时不返回（保留上一次的数据） */
  const queryEchartsData = (params: AjDashboardChartReqVO) => queryData(params, route.query)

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
  const mapLinkageParams = (e: LinkageMessage, paramsConfig: LinkageParam[]) => {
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
  // onData 收到的是 data/widgetData.ts 的 ChartData，结构由 chartType 决定、各组件按自己的类型读取，所以参数放宽为 any
  const loadDynamicData = (
    params: AjDashboardChartReqVO | undefined,
    refreshTime: number,
    onData: (res: any) => void
  ) => {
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
