<script lang="ts" setup>
import { Echart } from '@/components/echart'
import echarts from '@/plugins/echarts'
import {
  applyAxisLimit,
  axisLimit,
  axisLabelInterval
} from '@/views/report/ajreport/dashboard/components/core/charts/axis'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetMoreBarLineChart' })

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
  tooltip: {
    trigger: 'item',
    axisPointer: {
      type: 'shadow'
    }
  },
  grid: {
    left: '2%',
    right: '4%',
    bottom: '14%',
    top: '16%',
    containLabel: true
  },
  legend: {},
  xAxis: {
    type: 'category',
    data: ['2012', '2013', '2014', '2015', '2016', '2017', '2018', '2019'],
    axisLine: {
      lineStyle: {
        color: '#cdd5e2'
      }
    },
    axisLabel: {
      textStyle: {
        color: '#666666'
      }
    }
  },
  yAxis: [
    {
      type: 'value',
      axisLine: {
        show: true,
        lineStyle: {
          color: '#cdd5e2'
        }
      },
      splitLine: {
        show: false
      },
      axisLabel: {
        textStyle: {
          color: '#666666'
        }
      }
    },
    {
      type: 'value',
      nameTextStyle: {
        color: '#666666'
      },
      axisLine: {
        lineStyle: {
          color: '#cdd5e2'
        }
      },
      splitLine: {
        show: false
      },
      axisLabel: {
        show: true,
        textStyle: {
          color: '#666666'
        }
      }
    }
  ],
  series: [
    {
      name: '调解成功',
      type: 'bar',
      itemStyle: {
        normal: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {
              offset: 0,
              color: '#29acff'
            },
            {
              offset: 1,
              color: '#4bdfff'
            }
          ]),
          barBorderRadius: 6
        }
      },
      data: []
    },
    {
      name: '调解失败',
      type: 'bar',
      itemStyle: {
        normal: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            {
              offset: 0,
              color: '#3d93f2'
            },
            {
              offset: 1,
              color: '#5dc1fd'
            }
          ]),
          barBorderRadius: 6
        }
      },
      data: []
    },
    {
      name: '调解成功率',
      type: 'line',
      yAxisIndex: 1, //使用的 y 轴的 index，在单个图表实例中存在多个 y轴的时候有用
      smooth: false, //平滑曲线显示
      symbol: 'circle', //标记的图形为实心圆
      symbolSize: 8, //标记的大小
      /*itemStyle: {
        normal: {
          color: '#ffa43a',
          borderColor: 'rgba(255, 234, 0, 0.5)', //圆点透明 边框
          borderWidth: 5
        },
      },*/
      lineStyle: {
        color: '#ffa43a'
      },
      data: []
    }
  ]
})

// 静态数据的三个系列（两柱一线）：动态数据会整体换掉 series，切回静态时换回这一组再填数据
const staticSeries = options.value.series

/** 修改图表 options 属性 */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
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

/** 获取堆叠样式 */
function getStackStyle() {
  const optionsSetup = props.value!.setup
  let style = ''
  if (optionsSetup.stackStyle === 'upDown') {
    style = 'total'
  }
  return style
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
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  // 从动态数据切回静态时，series 可能已换成动态的系列（个数、类型不同），先换回静态的三个系列
  if (options.value.series !== staticSeries) {
    options.value.series = staticSeries
  }
  const series = options.value.series
  let axis: any[] = []
  let bar1: any[] = []
  let bar2: any[] = []
  let line: any[] = []
  for (const i in val) {
    axis[i] = val[i].date
    bar1[i] = val[i].unsales
    bar2[i] = val[i].manus
    line[i] = val[i].sales
  }
  const legendName: any[] = []
  legendName.push('调解成功')
  legendName.push('调解失败')
  legendName.push('调解成功率')
  // x轴
  options.value.xAxis.data = axis
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  // series
  for (const i in series) {
    if (series[i].type === 'bar') {
      series[i].name = legendName[i]
      series[i].type = 'bar'
      series[i].barGap = optionsSetup.barGap + '%'
      series[i].barMinHeight = optionsSetup.minHeight
      series[i].stack = getStackStyle()
      series[i].label = {
        show: optionsSetup.isShowBar,
        position: optionsSetup.fontPositionBar,
        distance: optionsSetup.fontDistanceBar,
        fontSize: optionsSetup.fontSizeBar,
        color: optionsSetup.fontColorBar,
        fontWeight: optionsSetup.fontWeightBar,
        formatter: !!optionsSetup.percentSignBar ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleBar,
        fontFamily: optionsSetup.fontFamilyBar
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
      series[i].barWidth = optionsSetup.maxWidth
      series[i].itemStyle.normal['barBorderRadius'] = optionsSetup.radius
      series[i].itemStyle.normal['color'] = arrColor[i]
    } else if (series[i].type === 'line') {
      series[i].name = legendName[i]
      series[i].type = 'line'
      series[i].yAxisIndex = 1
      series[i].symbol = optionsSetup.symbol
      series[i].showSymbol = optionsSetup.markPoint
      series[i].symbolSize = optionsSetup.pointSize
      series[i].smooth = optionsSetup.smoothCurve
      if (optionsSetup.area) {
        series[i].areaStyle = {
          opacity: optionsSetup.areaThickness / 100
        }
      } else {
        series[i].areaStyle = {
          opacity: 0
        }
      }
      series[i].itemStyle = {
        normal: {
          color: arrColor[i]
        }
      }
      series[i].lineStyle = {
        color: arrColor[i],
        width: optionsSetup.lineWidth
      }
      series[i].label = {
        show: optionsSetup.isShowLine,
        position: optionsSetup.fontPositionLine,
        distance: optionsSetup.fontDistanceLine,
        fontSize: optionsSetup.fontSizeLine,
        color: optionsSetup.fontColorLine,
        fontWeight: optionsSetup.fontWeightLine,
        formatter: !!optionsSetup.percentSignLine ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleLine,
        fontFamily: optionsSetup.fontFamilyLine
      }
    }
  }
  series[0].data = bar1
  series[1].data = bar2
  series[2].data = line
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
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.xAxis.data = val.xAxis
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  const series: any[] = []
  const legendName: any[] = []
  for (const i in val.series) {
    legendName.push(val.series[i].name)
    const obj: any = {}
    if (val.series[i].type === 'bar') {
      obj.name = val.series[i].name
      obj.type = val.series[i].type
      obj.barGap = optionsSetup.barGap + '%'
      obj.barMinHeight = optionsSetup.minHeight
      obj.stack = getStackStyle()
      obj.label = {
        show: optionsSetup.isShowBar,
        position: optionsSetup.fontPositionBar,
        distance: optionsSetup.fontDistanceBar,
        fontSize: optionsSetup.fontSizeBar,
        color: optionsSetup.fontColorBar,
        fontWeight: optionsSetup.fontWeightBar,
        formatter: !!optionsSetup.percentSignBar ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleBar,
        fontFamily: optionsSetup.fontFamilyBar
      }
      obj.barWidth = optionsSetup.maxWidth
      obj.itemStyle = {
        normal: {
          color: arrColor[i],
          barBorderRadius: optionsSetup.radius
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
    } else if (val.series[i].type === 'line') {
      obj.name = val.series[i].name
      obj.type = val.series[i].type
      obj.yAxisIndex = 1
      obj.symbol = optionsSetup.symbol
      obj.showSymbol = optionsSetup.markPoint
      obj.symbolSize = optionsSetup.pointSize
      obj.smooth = optionsSetup.smoothCurve
      if (optionsSetup.area) {
        obj.areaStyle = {
          opacity: optionsSetup.areaThickness / 100
        }
      } else {
        obj.areaStyle = {
          opacity: 0
        }
      }
      obj.itemStyle = {
        normal: {
          color: arrColor[i]
        }
      }
      obj.lineStyle = {
        color: arrColor[i],
        width: optionsSetup.lineWidth
      }
      obj.label = {
        show: optionsSetup.isShowLine,
        position: optionsSetup.fontPositionLine,
        distance: optionsSetup.fontDistanceLine,
        fontSize: optionsSetup.fontSizeLine,
        color: optionsSetup.fontColorLine,
        fontWeight: optionsSetup.fontWeightLine,
        formatter: !!optionsSetup.percentSignLine ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleLine,
        fontFamily: optionsSetup.fontFamilyLine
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
  options.value.series = series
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
