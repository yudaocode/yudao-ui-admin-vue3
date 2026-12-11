import { watch } from 'vue'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import { toRowArray } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

/**
 * 桑基图、矩形树图、树图、轮播图片共用的取数：静态、动态数据都整理成行数组（见 toRowArray）交给 render。
 *
 * - 联动收到的参数只保存在组件运行时（同文本、图片组件），不写回 props：一次联动只取一次数，不因改写 props 再触发监听；
 * - 没有选数据集（dynamicData 为空串、空对象）时不取数，按没有数据显示；
 * - 只在数据配置（data）变化时重新取数，样式配置变化由组件自己刷新 options；
 * - 每次取数（含定时刷新的每一次）都是一个新的请求对象，只有最近一次的结果能渲染：
 *   换数据集、取消绑定、切到静态、联动改参数，或同一配置的慢刷新晚于新刷新返回时，旧结果都丢弃。
 */
export const useFlowChartData = (
  props: { value?: Record<string, any>; ispreview: boolean },
  render: (rows: unknown[]) => void
) => {
  const {
    styleObj,
    optionsData,
    registerLinkageTarget,
    stopRefresh,
    startRefresh,
    queryEchartsData
  } = useWidget(props, { setOptionsData })

  const isStaticData = () => optionsData.value.dataType == 'staticData'

  // 联动收到的取数参数：键为 contextData 的参数名
  const linkageContextData: Record<string, any> = {}

  /** 取数参数：配置的 dynamicData，contextData 叠加联动收到的值（只覆盖已有的键）；没有数据集时为 undefined */
  const getDynamicData = () => {
    const dynamicData = optionsData.value.dynamicData
    if (!dynamicData?.setCode) return undefined
    const contextData = { ...dynamicData.contextData }
    Object.keys(linkageContextData).forEach((key) => {
      if (key in contextData) {
        contextData[key] = linkageContextData[key]
      }
    })
    return { ...dynamicData, contextData }
  }

  // 最近一次取数的请求对象；为 undefined 时没有要渲染的动态结果
  let latestRequest: object | undefined

  /** 取一次动态数据：返回时不是最近一次请求就丢弃 */
  const fetchData = (params: NonNullable<ReturnType<typeof getDynamicData>>) => {
    const request = {}
    latestRequest = request
    queryEchartsData(params).then((res) => {
      if (latestRequest === request) {
        render(toRowArray(res))
      }
    })
  }

  /** 取数并渲染；也是联动目标收到消息时的处理 */
  function setOptionsData(e?, paramsConfig?) {
    stopRefresh() // 先停掉上一次的定时任务，避免重复刷新
    latestRequest = undefined // 之前发出的取数一律作废
    if (e && paramsConfig) {
      paramsConfig.forEach((conf) => {
        if (conf.targetKey) {
          linkageContextData[conf.targetKey] = e[conf.originKey]
        }
      })
    }
    if (isStaticData()) {
      render(toRowArray(optionsData.value.staticData))
      return
    }
    const params = getDynamicData()
    if (!params) {
      render([])
      return
    }
    fetchData(params)
    // 预览时按刷新时间定时取数（设计器里只取一次），同 useWidget.loadDynamicData
    if (props.ispreview) {
      startRefresh(() => fetchData(params), optionsData.value.refreshTime)
    }
  }

  watch(
    () => props.value!.data,
    () => setOptionsData(),
    { deep: true }
  )

  return { styleObj, registerLinkageTarget, setOptionsData }
}
