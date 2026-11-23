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
// TODO @AI：优化代码；DONE：V4 改成 <script setup>，取数、定时刷新和联动目标走共用的 support/useWidget.ts；图表配置的拼装（含 axisLimit 轴界、堆叠、双 Y 轴、对比图）逐段照搬，配置对象何时整体替换、何时原地修改（决定宿主 Echart 合并还是重建）与改前一致
// TODO @AI：uncoss
import { Echart } from '@/components/Echart'
import { axisLimit } from '@/views/report/ajreport/dashboard/designer/support/axisLimit'
import { useWidget } from '@/views/report/ajreport/dashboard/designer/support/useWidget'

defineOptions({ name: 'widgetBarLineStackChart' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const {
  optionsStyle,
  styleObj,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })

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
      data: [],
      name: '',
      type: 'bar',
      barGap: '0%',
      itemStyle: {
        barBorderRadius: null
      }
    },
    {
      data: [],
      name: '',
      type: 'line',
      itemStyle: {}
    }
  ]
})

// 修改图标options属性
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsTooltip()
  setOptionsMargin()
  setOptionsLegend()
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
    max: axisLimit(optionsSetup.maxX, true),
    min: axisLimit(optionsSetup.minX, true),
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
  const yAxis = [
    {
      max: axisLimit(optionsSetup.maxYLeft),
      min: axisLimit(optionsSetup.minYLeft),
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
      max: axisLimit(optionsSetup.maxYRight),
      min: axisLimit(optionsSetup.minYRight),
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

// tooltip 提示语设置，鼠标放置显示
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

// 图例操作 legend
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
  const optionsSetup = props.value!.setup
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, (res) =>
        renderingFn(optionsSetup, res)
      )
}

//去重
function setUnique(arr) {
  let newArr: any[] = []
  arr.forEach((item) => {
    return newArr.includes(item) ? '' : newArr.push(item)
  })
  return newArr
}

function getStaticSeriesData(xAxisList, yAxis, data, type) {
  const typeData = new Array(xAxisList.length).fill(0)
  for (const i in xAxisList) {
    for (const j in data) {
      if (data[j].name === yAxis && data[j].axis === xAxisList[i]) {
        typeData[i] = data[j][type]
      }
    }
  }
  return typeData
}

//静态数据
function staticDataFn(val) {
  const optionsSetup = props.value!.setup
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  //数据
  const series: any[] = []
  let xAxisList: any[] = []
  let yAxisList: any[] = []
  for (const i in val) {
    xAxisList[i] = val[i].axis
    yAxisList[i] = val[i].name
  }
  xAxisList = setUnique(xAxisList)
  yAxisList = setUnique(yAxisList)
  const legendName = yAxisList
  for (let i = 0; i < yAxisList.length; i++) {
    const bar = getStaticSeriesData(xAxisList, yAxisList[i], val, 'bar')
    series.push({
      name: yAxisList[i],
      type: 'bar',
      data: bar,
      barGap: optionsSetup.barGap + '%',
      barMinHeight: optionsSetup.minHeight,
      stack: getStackStyle(),
      barWidth: optionsSetup.maxWidth,
      label: {
        show: optionsSetup.isShowBar,
        position: optionsSetup.fontPositionBar,
        distance: optionsSetup.fontDistanceBar,
        fontSize: optionsSetup.fontSizeBar,
        color: optionsSetup.fontColorBar,
        fontWeight: optionsSetup.fontWeightBar,
        formatter: !!optionsSetup.percentSignBar ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleBar,
        fontFamily: optionsSetup.fontFamilyBar
      },
      //颜色，圆角属性
      itemStyle: {
        normal: {
          color: arrColor[i],
          barBorderRadius: optionsSetup.radius
        }
      },
      //柱体背景属性
      showBackground: optionsSetup.isShowBackground,
      backgroundStyle: {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
    })
  }
  for (let i = 0; i < yAxisList.length; i++) {
    const line = getStaticSeriesData(xAxisList, yAxisList[i], val, 'line')
    series.push({
      name: yAxisList[i],
      type: 'line',
      data: line,
      yAxisIndex: 1,
      symbol: optionsSetup.symbol,
      showSymbol: optionsSetup.markPoint,
      symbolSize: optionsSetup.pointSize,
      smooth: optionsSetup.smoothCurve,
      itemStyle: {
        normal: {
          color: arrColor[i]
        }
      },
      // 线条
      lineStyle: {
        color: arrColor[i],
        width: optionsSetup.lineWidth
      },
      areaStyle: {
        opacity: optionsSetup.area ? optionsSetup.areaThickness / 100 : 0
      },
      label: {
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
    })
  }
  // 根据图表的宽度 x轴的字体大小、长度来估算X轴的label能展示多少个字
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / xAxisList.length / optionsSetup.textFontSizeX) as any)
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
  if (optionsSetup.textRowsBreakAuto) {
    options.value.xAxis.axisLabel = axisLabel
  }
  options.value.series = series
  options.value.xAxis.data = xAxisList
  options.value.yAxis.data = []
  options.value.xAxis.type = 'category'
  options.value.yAxis.type = 'value'
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

// 动态数据
function renderingFn(optionsSetup, val) {
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.xAxis.data = val.xAxis
  options.value.yAxis.data = []
  options.value.xAxis.type = 'category'
  options.value.yAxis.type = 'value'
  const series: any[] = []
  let legendName: any[] = []
  for (const i in val.series) {
    legendName.push(val.series[i].name)
  }
  legendName = setUnique(legendName)
  for (let i = 0; i < legendName.length; i++) {
    const bar = getDynamicSeriesData(legendName[i], val.series, 'bar')
    series.push({
      name: legendName[i],
      type: 'bar',
      data: bar,
      barGap: optionsSetup.barGap + '%',
      barMinHeight: optionsSetup.minHeight,
      stack: getStackStyle(),
      barWidth: optionsSetup.maxWidth,
      label: {
        show: optionsSetup.isShowBar,
        position: optionsSetup.fontPositionBar,
        distance: optionsSetup.fontDistanceBar,
        fontSize: optionsSetup.fontSizeBar,
        color: optionsSetup.fontColorBar,
        fontWeight: optionsSetup.fontWeightBar,
        formatter: !!optionsSetup.percentSignBar ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyleBar,
        fontFamily: optionsSetup.fontFamilyBar
      },
      //颜色，圆角属性
      itemStyle: {
        normal: {
          color: arrColor[i],
          barBorderRadius: optionsSetup.radius
        }
      },
      //柱体背景属性
      showBackground: optionsSetup.isShowBackground,
      backgroundStyle: {
        color: optionsSetup.backgroundStyleColor,
        borderColor: optionsSetup.backgroundStyleBorderColor,
        borderWidth: optionsSetup.backgroundStyleBorderWidth,
        borderType: optionsSetup.backgroundStyleBorderType,
        shadowBlur: optionsSetup.backgroundStyleShadowBlur,
        shadowColor: optionsSetup.backgroundStyleShadowColor,
        opacity: optionsSetup.backgroundStyleOpacity / 100
      }
    })
  }
  for (let i = 0; i < legendName.length; i++) {
    const line = getDynamicSeriesData(legendName[i], val.series, 'line')
    series.push({
      name: legendName[i],
      type: 'line',
      data: line,
      yAxisIndex: 1,
      symbol: optionsSetup.symbol,
      showSymbol: optionsSetup.markPoint,
      symbolSize: optionsSetup.pointSize,
      smooth: optionsSetup.smoothCurve,
      itemStyle: {
        normal: {
          color: arrColor[i]
        }
      },
      // 线条
      lineStyle: {
        color: arrColor[i],
        width: optionsSetup.lineWidth
      },
      areaStyle: {
        opacity: optionsSetup.area ? optionsSetup.areaThickness / 100 : 0
      },
      label: {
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
    })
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
  if (optionsSetup.textRowsBreakAuto) {
    options.value.xAxis.axisLabel = axisLabel
  }
  options.value.series = series
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

function getDynamicSeriesData(legend, series, type) {
  let data: any[] = []
  for (const i in series) {
    if (series[i].name === legend && series[i].type === type) {
      data = series[i].data
    }
  }
  return data
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

onMounted(() => {
  editorOptions()
  registerLinkageTarget() // 联动-目标组件逻辑
})
</script>

<style scoped lang="scss">
.echarts {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
