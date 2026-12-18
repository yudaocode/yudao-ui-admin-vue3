<script lang="ts" setup>
import { Echart } from '@/components/echart'
import {
  applyAxisLimit,
  axisLimit,
  axisLabelInterval
} from '@/views/report/ajreport/dashboard/components/core/charts/axis'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetBarDoubleYaxisChart' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsStyle,
  styleObj,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })

const options = ref<any>({
  color: [],
  grid: {},
  title: {
    text: '',
    textStyle: {
      color: '#fff'
    }
  },
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b} : {c}%'
  },
  legend: {
    textStyle: {
      color: '#fff'
    }
  },
  xAxis: [
    {
      type: 'category',
      data: [],
      axisLabel: {
        show: false,
        textStyle: {
          color: '#fff'
        }
      }
    }
  ],
  yAxis: [
    {
      type: 'value',
      name: '',
      min: 0,
      max: 250,
      interval: 50,
      axisLabel: {
        show: true,
        textStyle: {
          color: '#fff'
        }
      }
    },
    {
      type: 'value',
      name: '',
      min: 0,
      max: 25,
      interval: 5,
      axisLabel: {
        show: true,
        textStyle: {
          color: '#fff'
        }
      }
    }
  ],
  series: [
    {
      name: '',
      type: 'bar',
      yAxisIndex: 0,
      data: [],
      itemStyle: {
        barBorderRadius: null
      }
    },
    {
      name: '',
      type: 'bar',
      yAxisIndex: 1,
      data: [],
      itemStyle: {}
    }
  ]
})

/** 修改图表 options 属性 */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsBar()
  setOptionsTooltip()
  setOptionsData()
  setOptionsMargin()
  setOptionsLegend()
  setOptionsColor()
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

/** X轴设置 */
function setOptionsX() {
  const optionsSetup = props.value!.setup
  const xAxis = {
    type: 'category',
    // 坐标轴是否显示
    show: optionsSetup.isShowX,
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
      interval: axisLabelInterval(optionsSetup.textIntervalX),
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
    axisLine: {
      show: optionsSetup.isShowAxisLineX,
      lineStyle: {
        color: optionsSetup.lineColorX,
        width: optionsSetup.lineWidthX
      }
    },
    axisTick: {
      show: optionsSetup.isShowAxisLineX,
      lineStyle: {
        color: optionsSetup.lineColorX,
        width: optionsSetup.lineWidthX
      }
    },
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

/** Y轴设置 */
function setOptionsY() {
  const optionsSetup = props.value!.setup
  const yAxis = [
    {
      max: axisLimit(optionsSetup.maxYLeft, 'max'),
      min: axisLimit(optionsSetup.minYLeft, 'min'),
      type: 'value',
      scale: optionsSetup.scaleYLeft,
      // 均分
      splitNumber: optionsSetup.splitNumberYLeft,
      // 坐标轴是否显示
      show: optionsSetup.isShowYLeft,
      position: optionsSetup.positionYLeft,
      offset: optionsSetup.offsetYLeft,
      // 坐标轴名称
      name: optionsSetup.textNameYLeft,
      nameLocation: optionsSetup.nameLocationYLeft,
      // 别名
      nameTextStyle: {
        color: optionsSetup.nameColorYLeft,
        fontSize: optionsSetup.nameFontSizeYLeft,
        fontWeight: optionsSetup.nameFontWeightYLeft,
        fontStyle: optionsSetup.nameFontStyleYLeft,
        fontFamily: optionsSetup.nameFontFamilyYLeft
      },
      axisLabel: {
        show: optionsSetup.isShowAxisLabelYLeft,
        // 文字角度
        rotate: optionsSetup.textAngleYLeft,
        textStyle: {
          // 坐标文字颜色
          color: optionsSetup.textColorYLeft,
          fontSize: optionsSetup.textFontSizeYLeft,
          fontWeight: optionsSetup.textFontWeightYLeft,
          fontStyle: optionsSetup.textFontStyleYLeft,
          fontFamily: optionsSetup.textFontFamilyYLeft
        }
      },
      axisLine: {
        show: optionsSetup.isShowAxisLineYLeft,
        lineStyle: {
          width: optionsSetup.lineWidthYLeft,
          color: optionsSetup.lineColorYLeft
        }
      },
      axisTick: {
        // 刻度
        show: optionsSetup.isShowAxisLineYLeft,
        lineStyle: {
          width: optionsSetup.lineWidthYLeft,
          color: optionsSetup.lineColorYLeft
        }
      },
      splitLine: {
        show: optionsSetup.isShowSplitLineYLeft,
        lineStyle: {
          color: optionsSetup.splitLineColorYLeft,
          width: optionsSetup.splitLineFontWidthYLeft
        }
      }
    },
    {
      max: axisLimit(optionsSetup.maxYRight, 'max'),
      min: axisLimit(optionsSetup.minYRight, 'min'),
      type: 'value',
      scale: optionsSetup.scaleYRight,
      // 均分
      splitNumber: optionsSetup.splitNumberYRight,
      // 坐标轴是否显示
      show: optionsSetup.isShowYRight,
      position: optionsSetup.positionYRight,
      offset: optionsSetup.offsetYRight,
      // 坐标轴名称
      name: optionsSetup.textNameYRight,
      nameLocation: optionsSetup.nameLocationYRight,
      // 别名
      nameTextStyle: {
        color: optionsSetup.nameColorYRight,
        fontSize: optionsSetup.nameFontSizeYRight,
        fontWeight: optionsSetup.nameFontWeightYRight,
        fontStyle: optionsSetup.nameFontStyleYRight,
        fontFamily: optionsSetup.nameFontFamilyYRight
      },
      axisLabel: {
        show: optionsSetup.isShowAxisLabelYRight,
        // 文字角度
        rotate: optionsSetup.textAngleYRight,
        textStyle: {
          // 坐标文字颜色
          color: optionsSetup.textColorYRight,
          fontSize: optionsSetup.textFontSizeYRight,
          fontWeight: optionsSetup.textFontWeightYRight,
          fontStyle: optionsSetup.textFontStyleYRight,
          fontFamily: optionsSetup.textFontFamilyYRight
        }
      },
      axisLine: {
        show: optionsSetup.isShowAxisLineYRight,
        lineStyle: {
          width: optionsSetup.lineWidthYRight,
          color: optionsSetup.lineColorYRight
        }
      },
      axisTick: {
        // 刻度
        show: optionsSetup.isShowAxisLineYRight,
        lineStyle: {
          width: optionsSetup.lineWidthYRight,
          color: optionsSetup.lineColorYRight
        }
      },
      splitLine: {
        show: optionsSetup.isShowSplitLineYRight,
        lineStyle: {
          color: optionsSetup.splitLineColorYRight,
          width: optionsSetup.splitLineFontWidthYRight
        }
      }
    }
  ]
  options.value.yAxis = yAxis
}

/** 柱体设置 数值设置 */
function setOptionsBar() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  for (const key in series) {
    if (series[key].type === 'bar') {
      series[key].barGap = optionsSetup.barGap + '%'
      series[key].label = {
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
      series[key].barWidth = optionsSetup.maxWidth
      series[key].barMinHeight = optionsSetup.minHeight
      series[key].itemStyle.barBorderRadius = optionsSetup.radius
      //柱体背景属性
      series[key].showBackground = optionsSetup.isShowBackground
      series[key].backgroundStyle = {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
    }
  }
  options.value.series = series
}

/** tooltip 设置 */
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

/** 边距设置 */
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

/** 设置图例 */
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
  if (null == legendName || legendName === '') {
    for (let i = 0; i < name.length; i++) {
      series[i].name = name[i]
    }
    options.value.legend['data'] = name
  } else {
    // 名称个数多于系列数时多出的名称忽略
    const arr = legendName.split('|').slice(0, series.length)
    for (let i = 0; i < arr.length; i++) {
      series[i].name = arr[i]
    }
    options.value.legend['data'] = arr
  }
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

/** 数据处理 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

/** 渲染静态数据 */
function staticDataFn(val) {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  let axis: any[] = []
  let bar1: any[] = []
  let bar2: any[] = []
  for (const i in val) {
    axis[i] = val[i].axis
    bar1[i] = val[i].bar1
    bar2[i] = val[i].bar2
  }
  // x轴
  options.value.xAxis.data = axis
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  // series
  series[0].data = bar1
  series[1].data = bar2

  const legendName: any[] = []
  legendName.push('bar1')
  legendName.push('bar2')
  // 根据图表的宽度 x轴的字体大小、长度来估算X轴的label能展示多少个字
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / axis.length / optionsSetup.textFontSizeX) as any)
  const axisLabel = {
    show: optionsSetup.isShowAxisLabelX,
    interval: axisLabelInterval(optionsSetup.textIntervalX),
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
        if (!(i % rowsNum)) {
          str += '\n'
        }
      }
      return str
    }
  }
  if (optionsSetup.textRowsBreakAuto) {
    options.value.xAxis.axisLabel = axisLabel
  }
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

/** 渲染动态数据 */
function renderingFn(val) {
  const optionsSetup = props.value!.setup
  options.value.xAxis.data = val.xAxis
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  // series
  const series = options.value.series
  const legendName: any[] = []
  let k = 0
  for (const i in val.series) {
    if (val.series[i].type === 'bar') {
      series[k]['data'] = val.series[i].data
      k++
      legendName.push(val.series[i].name)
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
    interval: axisLabelInterval(optionsSetup.textIntervalX),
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
        if (!(i % rowsNum)) {
          str += '\n'
        }
      }
      return str
    }
  }
  if (optionsSetup.textRowsBreakAuto) {
    options.value.xAxis.axisLabel = axisLabel
  }
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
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
