<script lang="ts" setup>
import { Echart } from '@/components/echart'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetFunnel' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  color: [],
  title: {
    text: '',
    textStyle: {
      color: '#fff'
    }
  },
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b} : {c}'
  },
  legend: {
    x: 'center',
    y: '92%',
    textStyle: {
      color: '#fff'
    }
  },
  series: [
    {
      name: '',
      type: 'funnel',
      left: 'center',
      width: '80%',
      sort: 'descending',
      label: {
        normal: {
          show: true,
          position: 'inside',
          formatter: '{c}',
          textStyle: {
            color: '#fff',
            fontSize: 14
          }
        },
        emphasis: {
          position: 'inside',
          formatter: '{b}: {c}'
        }
      },
      itemStyle: {
        normal: {
          opacity: 0.8,
          borderColor: 'rgba(12, 13, 43, .9)',
          borderWidth: 1,
          shadowBlur: 4,
          shadowOffsetX: 0,
          shadowOffsetY: 0,
          shadowColor: 'rgba(0, 0, 0, .6)'
        }
      },
      data: []
    }
  ]
})

/** 按当前配置刷新图表 options */
function editorOptions() {
  setEnding()
  setOptionsRange()
  setOptionsText()
  setOptionsTitle()
  setOptionsTooltip()
  setOptionsLegend()
  setOptionsColor()
  setOptionsData()
}

/** 翻转 */
function setEnding() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  if (optionsSetup.ending) {
    series[0].sort = 'ascending'
  } else {
    series[0].sort = 'descending'
  }
}

/** 配置面板里的量程值：数字、数字字符串有效；空或非数字为 undefined，回到 ECharts 自动量程（原行为） */
function toFunnelLimit(v: unknown) {
  if (v === null || v === undefined || String(v).trim() === '') {
    return undefined
  }
  const limit = Number(v)
  return Number.isFinite(limit) ? limit : undefined
}

/** 量程：配置后各层宽度按固定的最小、最大值换算，不随当前数据最大值变化 */
function setOptionsRange() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[0]
  series.min = toFunnelLimit(optionsSetup.funnelMin)
  series.max = toFunnelLimit(optionsSetup.funnelMax)
}

/** 数值设置 */
function setOptionsText() {
  const optionsSetup = props.value!.setup
  options.value.series[0].label['normal'] = {
    show: optionsSetup.isShow,
    position: optionsSetup.fontPosition,
    distance: optionsSetup.fontDistance,
    formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
    textStyle: {
      color: optionsSetup.fontColor,
      fontSize: optionsSetup.fontSize,
      fontWeight: optionsSetup.fontWeight,
      fontStyle: optionsSetup.fontStyle,
      fontFamily: optionsSetup.fontFamily
    }
  }
}

/** 标题修改 */
function setOptionsTitle() {
  const optionsSetup = props.value!.setup
  const title = {
    text: optionsSetup.text,
    show: optionsSetup.isShowTitle,
    left: optionsSetup.titleLeft,
    top: optionsSetup.titleTop + '%',
    itemGap: optionsSetup.titleItemGap,
    textStyle: {
      color: optionsSetup.textColor,
      fontSize: optionsSetup.textFontSize,
      fontWeight: optionsSetup.textFontWeight,
      fontStyle: optionsSetup.textFontStyle,
      fontFamily: optionsSetup.textFontFamily
    },
    subtext: optionsSetup.subtext,
    subtextStyle: {
      color: optionsSetup.subtextColor,
      fontWeight: optionsSetup.subtextFontWeight,
      fontSize: optionsSetup.subtextFontSize,
      fontStyle: optionsSetup.subtextFontStyle,
      fontFamily: optionsSetup.subtextFontFamily
    }
  }
  options.value.title = title
}

/** 提示语设置 tooltip */
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    trigger: 'item',
    show: optionsSetup.isShowTooltip,
    backgroundColor: optionsSetup.tooltipBackgroundColor,
    borderColor: optionsSetup.tooltipBorderColor,
    borderWidth: optionsSetup.tooltipBorderWidth,
    textStyle: {
      color: optionsSetup.tooltipColor,
      fontSize: optionsSetup.tooltipFontSize,
      fontWeight: optionsSetup.tooltipFontWeight,
      fontStyle: optionsSetup.tooltipFontStyle,
      fontFamily: optionsSetup.tooltipFontFamily
    }
  }
  options.value.tooltip = tooltip
}

/** 图例操作 legend */
function setOptionsLegend() {
  const optionsSetup = props.value!.setup
  const legend = {
    show: optionsSetup.isShowLegend,
    left: optionsSetup.lateralPosition,
    // 老数据没保存纵向位置时按配置项默认值「顶部」：设计器面板对缺的字段同样显示顶部（ECharts 6 不写时默认放底部）
    top: optionsSetup.longitudinalPosition || 'top',
    orient: optionsSetup.layoutFront,
    textStyle: {
      color: optionsSetup.legendColor,
      fontSize: optionsSetup.legendFontSize,
      fontWeight: optionsSetup.legendFontWeight,
      fontStyle: optionsSetup.legendFontStyle,
      fontFamily: optionsSetup.legendFontFamily
    },
    itemHeight: optionsSetup.legendHeight,
    itemWidth: optionsSetup.legendWidth
  }
  options.value.legend = legend
}

/** 图例颜色修改 */
function setOptionsColor() {
  const optionsSetup = props.value!.setup
  const customColor = optionsSetup.customColor
  if (!customColor) {
    return
  }
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.color = arrColor
  options.value = Object.assign({}, options.value)
}

/** 数据解析 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType == 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

/** 渲染静态数据 */
function staticDataFn(val) {
  const staticData = typeof val == 'string' ? JSON.parse(val) : val
  for (const key in options.value.series) {
    if (options.value.series[key].type == 'funnel') {
      options.value.series[key].data = staticData
    }
  }
}

/** 渲染动态数据 */
function renderingFn(val) {
  for (const key in options.value.series) {
    if (options.value.series[key].type == 'funnel') {
      options.value.series[key].data = val
    }
  }
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

editorOptions()
registerLinkageTarget() // 联动-目标组件逻辑
</script>

<template>
  <div :style="styleObj">
    <Echart
      ref="myVChart"
      class="overflow-hidden"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>
