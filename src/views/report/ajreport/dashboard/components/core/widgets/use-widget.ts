import type { PropType, Ref } from 'vue'
import type { ECharts } from 'echarts'
import type { AjDashboardGetDataReqVO } from '@/api/report/ajreport/dashboard'
import type { ComponentLinkage, LinkageParam } from '../linkage/linkage-state'
import type { LinkageMessage, LinkageTargetHandlers } from '../linkage/linkage-logic'

import { computed, inject, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { openWindow } from '@/utils/window'

import { linkageState } from '../linkage/linkage-state'
import {
  objToOne,
  queryEchartsData as queryData,
  queryEchartsDataPage as queryDataPage
} from '../data/widget-data'
import { DASHBOARD_REPORT_CODE_KEY } from '../data/report-code-context'
import {
  buildClickActionUrl,
  CLICK_ACTION,
  listenLinkageMessage,
  sendChartLinkageMessage,
  sendLinkageMessage
} from '../linkage/linkage-logic'

/**
 * 大屏渲染组件的公共骨架（取数和 objToOne 来自 data/widgetData.ts）。
 *
 * 提供：拆开的 value（optionsSetup、optionsData、optionsStyle）、外层容器样式、全部联动配置、取数、
 * 动态数据的定时刷新（卸载时清理），以及联动源（含图表点击及点击动作）、联动目标的注册。
 *
 * 联动的发送、监听在 linkage/linkageLogic.ts，这里按调用时的 props 和联动配置显式传参。
 */

/** 两个壳（designer/modules/widget-shell.vue、viewer/modules/widget-view.vue）传给每个渲染组件的三个属性 */
export const widgetProps = {
  value: Object as PropType<Record<string, any>>,
  ispreview: Boolean,
  // 当前组件，在工作区变量widgetInWorkbench中的索引
  widgetIndex: {
    type: Number,
    default: 0
  }
}

/** 大屏组件公共逻辑：样式、联动、取数与定时刷新 */
export const useWidget = (
  // 文本、表格等只作联动目标的组件没有 widgetIndex 属性（只有联动源用到它），按可选接收
  props: { value?: Record<string, any>; ispreview: boolean; widgetIndex?: number },
  handlers: LinkageTargetHandlers = {}
) => {
  const route = useRoute()
  // 当前大屏的编码：设计器、查看器提供（查看器的编码可能来自 props 而不是路由）；没有提供时退回路由 query
  const getInjectedReportCode = inject(DASHBOARD_REPORT_CODE_KEY, undefined)
  const currentReportCode = () =>
    getInjectedReportCode?.() || (route.query.reportCode as string | undefined)

  const optionsSetup = computed(() => props.value!.setup || {}) // 配置
  const optionsData = computed(() => props.value!.data || {}) // 数据
  const optionsStyle = computed(() => props.value!.position || {}) // 坐标
  /** 外层容器样式；图表族共用，背景等字段不同的组件各自定义 */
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

  // 本组件是否正在发送联动消息。事件总线同步调用，互为联动的组件（A↔B）会在发送过程中把级联消息传回来：
  // 如 A 选中后发给 B，B 清空已选值再发空值给 A。发送期间忽略传回自己的消息，保留发起方的选择
  let sendingLinkage = false

  /** 联动-源组件：向配置的目标组件发送 currentData */
  const emitLinkage = (currentData: LinkageMessage) => {
    if (!hasLinkageConfig()) {
      return
    }
    sendingLinkage = true
    try {
      sendLinkageMessage(getLinkageTargets(), currentData)
    } finally {
      sendingLinkage = false
    }
  }

  /** 本组件配置了点击动作（跳转链接、弹窗）；只在预览（后台预览、匿名分享）中执行，设计器里点击不跳转 */
  const hasClickAction = () =>
    props.ispreview &&
    (optionsSetup.value.clickAction === CLICK_ACTION.LINK ||
      optionsSetup.value.clickAction === CLICK_ACTION.DIALOG)

  /** 点击动作「弹窗」要打开的地址；为空时弹窗关闭。由组件模板里的 ClickActionDialog 显示 */
  const clickDialogUrl = ref('')

  /**
   * 执行点击动作：按 setup.clickUrl 代入点击值生成地址（见 buildClickActionUrl），地址无效时不执行。
   * 跳转按 setup.clickJumpMode 在本窗口或新窗口打开（同超链接组件的跳转方式），弹窗在本页弹窗里打开
   */
  const runClickAction = (params: Record<string, any>) => {
    const setup = optionsSetup.value
    const url = buildClickActionUrl(setup.clickUrl, params)
    if (!url) {
      console.warn('点击动作的目标地址无效，只支持 http、https 或本站路径', setup.clickUrl)
      return
    }
    if (setup.clickAction === CLICK_ACTION.DIALOG) {
      clickDialogUrl.value = url
    } else if (setup.clickJumpMode === 'self') {
      window.location.assign(url)
    } else {
      openWindow(url)
    }
  }

  /**
   * 联动-源组件（图表）：宿主 Echart 的实例就绪后绑定点击，点击时向配置的目标发送联动，再执行配置的点击动作。
   * 实例异步创建、词云等还会重建实例（旧实例由 Echart 销毁），所以每个新实例绑定一次；卸载后为 null。
   * 须在 onMounted 里调用，监听随组件卸载停止
   */
  const registerChartLinkage = (chartRef: Ref<{ chart?: ECharts | null } | null | undefined>) => {
    if (!hasLinkageConfig() && !hasClickAction()) {
      return
    }
    watch(
      () => chartRef.value && chartRef.value.chart,
      (chart) =>
        chart &&
        chart.on('click', (params) => {
          if (hasLinkageConfig()) {
            sendChartLinkageMessage(getLinkageTargets(), props.value!.widgetCode, params)
          }
          if (hasClickAction()) {
            runClickAction(params as Record<string, any>)
          }
        }),
      { immediate: true }
    )
  }

  // 联动已写过的取数参数名。URL 参数只作初始值：某个参数一旦被联动写过（含清空），之后取数不再用 URL 里的同名参数覆盖它，
  // 否则 URL 带了同名参数时联动永远不生效（如 ?q=99 时选下拉框后文本仍按 99 取数）
  const linkedKeys = new Set<string>()

  /** 记下这条联动消息写入的参数：只记取数参数 contextData 里已有的键（各组件都只覆盖已有的键） */
  const markLinkedKeys = (e: LinkageMessage, paramsConfig: LinkageParam[]) => {
    const contextData = optionsData.value.dynamicData?.contextData
    if (!e || !contextData || !paramsConfig) {
      return
    }
    paramsConfig.forEach((conf) => {
      if (conf.targetKey && conf.targetKey in contextData) {
        linkedKeys.add(conf.targetKey)
      }
    })
  }

  /** 联动-目标组件：须在 setup 或 onMounted 里同步调用，监听随组件卸载移除 */
  const registerLinkageTarget = () => {
    const { setOptionsData } = handlers
    listenLinkageMessage(props.value!.setup, allComponentLinkage.value, {
      ...handlers,
      // 本组件发送过程中同步传回的级联消息不处理（见 sendingLinkage）
      setOptionsData:
        setOptionsData &&
        ((e, paramsConfig) => {
          if (sendingLinkage) {
            return
          }
          markLinkedKeys(e, paramsConfig)
          setOptionsData(e, paramsConfig)
        })
    })
  }

  /** 组件取数：并入当前页面的 URL 参数（联动写过的参数以联动为准），失败时不返回（保留上一次的数据） */
  const queryEchartsData = (params: AjDashboardGetDataReqVO) =>
    queryData(params, route.query, linkedKeys, currentReportCode())
  /** 表格分页取数：同上并入 URL 参数，再写入页码、每页行数；返回当前页的行和全部行数，失败时 reject */
  const queryEchartsDataPage = (
    params: AjDashboardGetDataReqVO,
    pageNo: number,
    pageSize: number
  ) => queryDataPage(params, route.query, pageNo, pageSize, linkedKeys, currentReportCode())

  // 动态数据的定时刷新；同一时刻只保留一个，卸载时清理。
  // 刷新间隔不是正数（0、负数、未配置）时只停掉旧的、不再定时：setInterval 按 0 处理会连续取数
  let refreshTimer: ReturnType<typeof setInterval> | undefined
  const stopRefresh = () => {
    if (refreshTimer) {
      clearInterval(refreshTimer)
      refreshTimer = undefined
    }
  }
  const startRefresh = (fn: () => void, refreshTime: number) => {
    stopRefresh()
    if (!(refreshTime > 0)) {
      return
    }
    refreshTimer = setInterval(fn, refreshTime)
  }
  onBeforeUnmount(stopRefresh)

  /**
   * 联动目标收到消息：按参数映射把源组件的值写进取数参数 contextData（只写已有的键），返回 dynamicData。
   * 滚动文本、表格、日历、监控视频共用；文本、下拉框、按钮在组件内各自保存联动参数，不回写 props
   */
  const mapLinkageParams = (e: LinkageMessage, paramsConfig: LinkageParam[]) => {
    const data = optionsData.value
    data.dynamicData = data.dynamicData || {} // 兼容 dynamicData 为空
    const dynamicData = data.dynamicData
    if (e && data.dataType !== 'staticData' && Object.keys(dynamicData.contextData || {}).length) {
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
    params: AjDashboardGetDataReqVO | undefined,
    refreshTime: number,
    onData: (res: any) => void
  ) => {
    if (!params) {
      return
    }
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
    clickDialogUrl,
    registerLinkageTarget,
    queryEchartsData,
    queryEchartsDataPage,
    objToOne,
    startRefresh,
    stopRefresh,
    mapLinkageParams,
    loadDynamicData
  }
}
