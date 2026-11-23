<!--
 * @Descripttion: 大屏报表设计器-动态组件
 * @Author: qianlishi
 * @Date: 2021-4-15 16:38:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2023-3-9 17:38:44
-->
<template>
  <div :style="styleObj">
    <Echart
      ref="myVChart"
      class="echarts"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V4 改成 <script setup>，取数、定时刷新、联动源（图表点击）和联动目标走共用的 support/useWidget.ts；图表配置的拼装（含 axisLimit 轴界、堆叠、双 Y 轴、对比图）逐段照搬，配置对象何时整体替换、何时原地修改（决定宿主 Echart 合并还是重建）与改前一致
// TODO @AI：uncoss
import { Echart } from '@/components/Echart'
import { axisLimit } from '@/views/report/ajreport/dashboard/designer/support/axisLimit'
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/designer/support/useWidget'

defineOptions({ name: 'WidgetBarchart' })

const props = defineProps(widgetProps)
const {
  optionsStyle,
  styleObj,
  registerChartLinkage,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })
const myVChart = ref() // 宿主 Echart；联动源经它的 chart 绑定点击

const options = ref<any>({
  grid: {},
  legend: {
    textStyle: {
      color: '#fff'
    }
  },
  xAxis: {
    type: 'category',
    data: [],
    axisLabel: {
      show: true,
      textStyle: {
        color: '#fff'
      }
    }
  },
  yAxis: {
    type: 'value',
    data: [],
    axisLabel: {
      show: true,
      textStyle: {
        color: '#fff'
      }
    }
  },
  series: [
    {
      data: [],
      type: 'bar',
      barGap: '0%',
      itemStyle: {
        borderRadius: null
      }
    }
  ]
})

// 修改图标options属性
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsLegend()
  setOptionsTooltip()
  setOptionsMargin()
  setOptionsData()
}

// 标题修改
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

// X轴设置
function setOptionsX() {
  const optionsSetup = props.value!.setup
  const xAxis = {
    type: 'category',
    // 坐标轴是否显示
    show: optionsSetup.isShowX,
    max: axisLimit(optionsSetup.maxX, !optionsSetup.verticalShow),
    min: axisLimit(optionsSetup.minX, !optionsSetup.verticalShow),
    position: optionsSetup.positionX,
    offset: optionsSetup.offsetX,
    // 坐标轴名称
    name: optionsSetup.nameX,
    nameLocation: optionsSetup.nameLocationX,
    nameTextStyle: {
      color: optionsSetup.nameColorX,
      fontSize: optionsSetup.nameFontSizeX,
      fontWeight: optionsSetup.nameFontWeightX,
      fontStyle: optionsSetup.nameFontStyleX,
      fontFamily: optionsSetup.nameFontFamilyX
    },
    // 轴反转
    inverse: optionsSetup.reversalX,
    axisLabel: {
      show: optionsSetup.isShowAxisLabelX,
      interval: optionsSetup.textIntervalX,
      // 文字角度
      rotate: optionsSetup.textAngleX,
      textStyle: {
        // 坐标文字颜色
        color: optionsSetup.textColorX,
        fontSize: optionsSetup.textFontSizeX,
        fontWeight: optionsSetup.textFontWeightX,
        fontStyle: optionsSetup.textFontStyleX,
        fontFamily: optionsSetup.textFontFamilyX
      }
    },
    // X轴线
    axisLine: {
      show: optionsSetup.isShowAxisLineX,
      lineStyle: {
        color: optionsSetup.lineColorX,
        width: optionsSetup.lineWidthX
      }
    },
    // X轴刻度线
    axisTick: {
      show: optionsSetup.isShowAxisLineX,
      lineStyle: {
        color: optionsSetup.lineColorX,
        width: optionsSetup.lineWidthX
      }
    },
    // X轴分割线
    splitLine: {
      show: optionsSetup.isShowSplitLineX,
      lineStyle: {
        color: optionsSetup.splitLineColorX,
        width: optionsSetup.splitLineWidthX
      }
    }
  }
  options.value.xAxis = xAxis
}

// Y轴设置
function setOptionsY() {
  const optionsSetup = props.value!.setup
  const yAxis = {
    max: axisLimit(optionsSetup.maxY, !!optionsSetup.verticalShow),
    min: axisLimit(optionsSetup.minY, !!optionsSetup.verticalShow),
    type: 'value',
    scale: optionsSetup.scale,
    // 均分
    splitNumber: optionsSetup.splitNumberY,
    // 坐标轴是否显示
    show: optionsSetup.isShowY,
    position: optionsSetup.positionY,
    offset: optionsSetup.offsetY,
    // 坐标轴名称
    name: optionsSetup.textNameY,
    nameLocation: optionsSetup.nameLocationY,
    nameTextStyle: {
      color: optionsSetup.nameColorY,
      fontSize: optionsSetup.nameFontSizeY,
      fontWeight: optionsSetup.nameFontWeightY,
      fontStyle: optionsSetup.nameFontStyleY,
      fontFamily: optionsSetup.nameFontFamilyY
    },
    // 轴反转
    inverse: optionsSetup.reversalY,
    axisLabel: {
      show: optionsSetup.isShowAxisLabelY,
      // 文字角度
      rotate: optionsSetup.textAngleY,
      //interval: optionsSetup.textIntervalY,
      textStyle: {
        // 坐标文字颜色
        color: optionsSetup.textColorY,
        fontSize: optionsSetup.textFontSizeY,
        fontWeight: optionsSetup.textFontWeightY,
        fontStyle: optionsSetup.textFontStyleY,
        fontFamily: optionsSetup.textFontFamilyY
      }
    },
    axisLine: {
      show: optionsSetup.isShowAxisLineY,
      lineStyle: {
        color: optionsSetup.lineColorY,
        width: optionsSetup.lineWidthY
      }
    },
    axisTick: {
      show: optionsSetup.isShowAxisLineY,
      lineStyle: {
        color: optionsSetup.lineColorY,
        width: optionsSetup.lineWidthY
      }
    },
    splitLine: {
      show: optionsSetup.isShowSplitLineY,
      lineStyle: {
        color: optionsSetup.splitLineColorY,
        width: optionsSetup.splitLineWidthY
      }
    }
  }
  options.value.yAxis = yAxis
}

// tooltip 设置
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    show: optionsSetup.isShowTooltip,
    trigger: optionsSetup.tooltipTrigger,
    axisPointer: {
      type: optionsSetup.tooltipAxisPointerType
    },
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

// 边距设置
function setOptionsMargin() {
  const optionsSetup = props.value!.setup
  const grid = {
    left: optionsSetup.marginLeft,
    right: optionsSetup.marginRight,
    bottom: optionsSetup.marginBottom,
    top: optionsSetup.marginTop,
    containLabel: true
  }
  options.value.grid = grid
}

// 图例
function setOptionsLegend() {
  const optionsSetup = props.value!.setup
  const legend = {
    show: optionsSetup.isShowLegend,
    left: optionsSetup.lateralPosition,
    //right: optionsSetup.lateralPosition,
    // 没保存纵向位置时放顶部（配置项默认值）；ECharts 6 默认主题会把图例放到底部压住图形
    top: optionsSetup.longitudinalPosition || 'top',
    //bottom: optionsSetup.longitudinalPosition,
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

// 图例名称设置
function setOptionsLegendName(name) {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  const legendName = optionsSetup.legendName
  // 图例没有手动写则显示原值，写了则显示新值
  if (null == legendName || legendName === '') {
    for (let i = 0; i < name.length; i++) {
      series[i].name = name[i]
    }
    options.value.legend['data'] = name
  } else {
    // 名称个数多于系列数时（原版此处读 undefined 抛 TypeError，宿主开发模式下会卡住后续更新），多出的名称忽略
    const arr = legendName.split('|').slice(0, series.length)
    for (let i = 0; i < arr.length; i++) {
      series[i].name = arr[i]
    }
    options.value.legend['data'] = arr
  }
}

//获取堆叠样式
function getStackStyle() {
  const optionsSetup = props.value!.setup
  let style = ''
  if (optionsSetup.stackStyle === 'upDown') {
    style = 'total'
  }
  return style
}

// 数据解析
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : dynamicDataFn(optionsData.refreshTime)
}

// 静态数据
function staticDataFn(val) {
  const optionsSetup = props.value!.setup
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  const series = options.value.series
  let axis: any[] = []
  let data: any[] = []
  for (const i in val) {
    axis[i] = val[i].axis
    data[i] = val[i].data
  }
  const legendName: any[] = []
  legendName.push('bar')
  for (const i in series) {
    if (series[i].type === 'bar') {
      series[i].type = 'bar'
      series[i].barGap = optionsSetup.barGap + '%'
      series[i].barWidth = optionsSetup.maxWidth
      series[i].barMinHeight = optionsSetup.minHeight
      series[i].label = {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      }
      // 获取颜色样式
      if (optionsSetup.colorStyle === 'same') {
        series[i].itemStyle = {
          normal: {
            color: arrColor[i],
            barBorderRadius: optionsSetup.radius
          }
        }
      } else {
        series[i].itemStyle = {
          normal: {
            color: (params) => {
              return arrColor[params.dataIndex]
            },
            barBorderRadius: optionsSetup.radius
          }
        }
      }
      //柱体背景属性
      series[i].showBackground = optionsSetup.isShowBackground
      series[i].backgroundStyle = {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
      series[i].data = data
    }
  }
  // 根据图表的宽度 x轴的字体大小、长度来估算X轴的label能展示多少个字
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / axis.length / optionsSetup.textFontSizeX) as any)
  const axisLabel = {
    show: optionsSetup.isShowAxisLabelX,
    interval: optionsSetup.textIntervalX,
    // 文字角度
    rotate: optionsSetup.textAngleX,
    textStyle: {
      // 坐标文字颜色
      color: optionsSetup.textColorX,
      fontSize: optionsSetup.textFontSizeX,
      fontWeight: optionsSetup.textFontWeightX,
      fontStyle: optionsSetup.textFontStyleX,
      fontFamily: optionsSetup.textFontFamilyX
    },
    // 自动换行
    formatter: function (value, _index) {
      const strs = value.split('')
      let str = ''
      for (let i = 0, s; (s = strs[i++]);) {
        str += s
        if (!(i % rowsNum)) str += '\n'
      }
      return str
    }
  }
  // x轴
  if (optionsSetup.verticalShow) {
    options.value.xAxis.data = []
    options.value.yAxis.data = axis
    options.value.xAxis.type = 'value'
    options.value.yAxis.type = 'category'
  } else {
    options.value.xAxis.data = axis
    options.value.yAxis.data = []
    options.value.xAxis.type = 'category'
    options.value.yAxis.type = 'value'
    if (optionsSetup.textRowsBreakAuto) {
      options.value.xAxis.axisLabel = axisLabel
    }
  }
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

// 动态数据
function dynamicDataFn(refreshTime) {
  const optionsSetup = props.value!.setup
  const optionsData = props.value!.data
  loadDynamicData(optionsData.dynamicData, refreshTime, (res) => renderingFn(optionsSetup, res))
}

function renderingFn(optionsSetup, val) {
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  const series: any[] = []
  const legendName: any[] = []
  for (const i in val.series) {
    legendName.push(val.series[i].name)
    const obj: any = {}
    if (val.series[i].type === 'bar') {
      obj.type = 'bar'
      obj.barGap = optionsSetup.barGap + '%'
      obj.stack = getStackStyle()
      obj.barWidth = optionsSetup.maxWidth
      obj.barMinHeight = optionsSetup.minHeight
      obj.label = {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      }
      // 获取颜色样式
      if (optionsSetup.colorStyle === 'same') {
        obj.itemStyle = {
          normal: {
            color: arrColor[i],
            barBorderRadius: optionsSetup.radius
          }
        }
      } else {
        obj.itemStyle = {
          normal: {
            color: (params) => {
              return arrColor[params.dataIndex]
            },
            barBorderRadius: optionsSetup.radius
          }
        }
      }
      //柱体背景属性
      obj.showBackground = optionsSetup.isShowBackground
      obj.backgroundStyle = {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
      obj.data = val.series[i].data
      series.push(obj)
    }
  }
  // 根据图表的宽度 x轴的字体大小、长度来估算X轴的label能展示多少个字
  const xAxisDataLength = val.length !== 0 ? val.xAxis.length : 1
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / xAxisDataLength / optionsSetup.textFontSizeX) as any)
  const axisLabel = {
    show: optionsSetup.isShowAxisLabelX,
    interval: optionsSetup.textIntervalX,
    // 文字角度
    rotate: optionsSetup.textAngleX,
    textStyle: {
      // 坐标文字颜色
      color: optionsSetup.textColorX,
      fontSize: optionsSetup.textFontSizeX,
      fontWeight: optionsSetup.textFontWeightX,
      fontStyle: optionsSetup.textFontStyleX,
      fontFamily: optionsSetup.textFontFamilyX
    },
    // 自动换行
    formatter: function (value, _index) {
      const strs = value.split('')
      let str = ''
      for (let i = 0, s; (s = strs[i++]);) {
        str += s
        if (!(i % rowsNum)) str += '\n'
      }
      return str
    }
  }
  // x轴
  if (optionsSetup.verticalShow) {
    options.value.xAxis.data = []
    options.value.yAxis.data = val.xAxis
    options.value.xAxis.type = 'value'
    options.value.yAxis.type = 'category'
  } else {
    options.value.xAxis.data = val.xAxis
    options.value.yAxis.data = []
    options.value.xAxis.type = 'category'
    options.value.yAxis.type = 'value'
    if (optionsSetup.textRowsBreakAuto) {
      options.value.xAxis.axisLabel = axisLabel
    }
  }
  options.value.series = series
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

onMounted(() => {
  editorOptions()
  registerLinkageTarget() // 联动-目标组件逻辑
  registerChartLinkage(myVChart) // 联动-源组件逻辑（需要 myVChart 的 chart，所以放在 mounted）
})
</script>

<style scoped lang="scss">
.echarts {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
