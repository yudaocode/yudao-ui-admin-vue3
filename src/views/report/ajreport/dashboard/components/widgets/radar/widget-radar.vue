<script lang="ts" setup>
import { Echart } from '@/components/echart'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import { looseEqual } from '@/views/report/ajreport/utils'

defineOptions({ name: 'WidgetRadar' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  title: {},
  legend: {},
  radar: {
    indicator: []
  },
  series: []
})

/** 按当前配置刷新图表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsRadar()
  setOptionsLegend()
  setOptionsTooltip()
  setOptionsMargin()
  setOptionsData()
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

/** 雷达设置 */
function setOptionsRadar() {
  const optionsSetup = props.value!.setup
  const axisLine = {
    show: optionsSetup.axisLineShow,
    lineStyle: {
      color: optionsSetup.axisLineColor,
      opacity: optionsSetup.axisLineOpacity / 100
    }
  }
  const axisName = {
    show: optionsSetup.axisNameShow,
    color: optionsSetup.axisNameColor,
    fontSize: optionsSetup.axisNameFontSize,
    fontStyle: optionsSetup.axisNamFontStyle,
    fontWeight: optionsSetup.axisNamFontWeight
  }
  const splitLine = {
    show: optionsSetup.splitLineShow,
    lineStyle: {
      color: optionsSetup.splitLineColor,
      opacity: optionsSetup.splitLineOpacity / 100
    }
  }
  options.value.radar.axisLine = axisLine
  // echarts5.X以上，name属性被替换为axisName
  options.value.radar.name = axisName
  options.value.radar.splitLine = splitLine
  options.value.radar.shape = optionsSetup.radarShape
  options.value.radar.splitNumber = optionsSetup.splitNumber
}

/** 图例配置 */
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

/** 图例名称设置 */
function setOptionsLegendName(name) {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  const legendName = optionsSetup.legendName
  // 图例没有手动写则显示原值，写了则显示新值
  if (null == legendName || legendName == '') {
    for (let i = 0; i < name.length; i++) {
      series[0].data[i].name = name[i]
    }
    options.value.legend['data'] = name
  } else {
    // 名称个数多于数据项时多出的名称忽略（同其他图表）：否则给不存在的数据项改名报错，图例也停在旧名称、与数据项对不上
    const arr = legendName.split('|').slice(0, series[0].data.length)
    for (let i = 0; i < arr.length; i++) {
      series[0].data[i].name = arr[i]
    }
    options.value.legend['data'] = arr
  }
}

/** tooltip 提示语设置，鼠标放置显示 */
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

/** 雷达大小设置 */
function setOptionsMargin() {
  options.value.radar.radius = '70%'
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
  const optionsSetup = props.value!.setup
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.color = arrColor
  // 雷达设置相关
  const indicator = optionsSetup.dynamicAddRadar
  options.value.radar.indicator = indicator
  // 雷达图key值
  const radarKeys: any[] = []
  for (const i in indicator) {
    radarKeys[i] = indicator[i].key
  }
  const name: any[] = []
  const data: any[] = []
  const legendName: any[] = []
  for (const i in val) {
    name[i] = val[i].name
  }
  for (const i in name) {
    const values = new Array(radarKeys.length).fill(0)
    for (const j in radarKeys) {
      for (const k in val) {
        if (looseEqual(val[k].name, name[i])) {
          values[j] = val[k][radarKeys[j]]
        }
      }
    }
    data.push({
      name: name[i],
      value: values,
      label: {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor == '' ? null : optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      },
      lineStyle: {
        normal: {
          width: optionsSetup.lineWidth,
          type: optionsSetup.lineType,
          color: arrColor[i]
        }
      }
    })
    legendName.push(name[i])
  }
  options.value.series[0] = {
    type: 'radar',
    data: data,
    symbolSize: optionsSetup.symbolSize,
    areaStyle: {
      normal: {
        opacity: optionsSetup.opacity / 100
      }
    }
  }
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

/**
 * 动态数据的顶点名：fieldNames（原字段名 → 显示名，见 field-mapping.ts 的 renameChartData）里有该顶点 key 的，
 * 顶点名换成显示名，其余顶点与配置相同；没有字段映射时原样返回配置。返回新的数组，不改配置
 */
function withFieldNames(indicator, fieldNames?: Record<string, string>) {
  if (!fieldNames || !Array.isArray(indicator)) {
    return indicator
  }
  return indicator.map((item) =>
    item && Object.prototype.hasOwnProperty.call(fieldNames, item.key)
      ? { ...item, name: fieldNames[item.key] }
      : item
  )
}

/** 渲染动态数据 */
function renderingFn(val) {
  const optionsSetup = props.value!.setup
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.color = arrColor
  // 雷达设置相关：取数仍按配置的顶点 key（原字段名），有字段映射时只把顶点名换成显示名
  const indicator = optionsSetup.dynamicAddRadar
  options.value.radar.indicator = withFieldNames(indicator, val.fieldNames)
  // 雷达图key值
  const radarKeys: any[] = []
  for (const i in indicator) {
    radarKeys[i] = indicator[i].key
  }
  const name: any[] = []
  const data: any[] = []
  const legendName: any[] = []
  for (const i in val.value) {
    name.push(val.value[i][val.name])
  }
  for (const i in name) {
    const values = new Array(radarKeys.length).fill(0)
    for (const j in radarKeys) {
      for (const k in val.value) {
        if (looseEqual(val.value[k][val.name], name[i])) {
          values[j] = val.value[k][radarKeys[j]]
        }
      }
    }
    data.push({
      name: name[i],
      value: values,
      label: {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor == '' ? null : optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      },
      lineStyle: {
        normal: {
          type: optionsSetup.lineType,
          color: arrColor[i]
        }
      }
    })
    legendName.push(name[i])
  }
  const series0 = {
    type: 'radar',
    data: data,
    symbolSize: optionsSetup.symbolSize,
    areaStyle: {
      normal: {
        opacity: optionsSetup.opacity / 100
      }
    }
  }
  options.value.series[0] = series0
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  editorOptions()
  registerLinkageTarget() // 联动-目标组件逻辑
})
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
