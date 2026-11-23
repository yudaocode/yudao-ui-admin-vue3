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

defineOptions({ name: 'WidgetBarLineSingleChart' })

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
    }
  ],
  series: [
    {
      name: '',
      type: 'bar',
      data: [],
      itemStyle: {
        barBorderRadius: null
      }
    },
    {
      name: '',
      type: 'line',
      data: [],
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
  setOptionsData()
  setOptionsMargin()
  setOptionsLegend()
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
      max: axisLimit(optionsSetup.maxY),
      min: axisLimit(optionsSetup.minY),
      type: 'value',
      scale: optionsSetup.scaleY,
      // 均分
      splitNumber: optionsSetup.splitNumberY,
      // 坐标轴是否显示
      show: optionsSetup.isShowY,
      position: optionsSetup.positionY,
      offset: optionsSetup.offsetY,
      // 坐标轴名称
      name: optionsSetup.textNameY,
      nameLocation: optionsSetup.nameLocationY,
      // 别名
      nameTextStyle: {
        color: optionsSetup.nameColorY,
        fontSize: optionsSetup.nameFontSizeY,
        fontWeight: optionsSetup.nameFontWeightY,
        fontStyle: optionsSetup.nameFontStyleY,
        fontFamily: optionsSetup.nameFontFamilyY
      },
      axisLabel: {
        show: optionsSetup.isShowAxisLabelY,
        // 文字角度
        rotate: optionsSetup.textAngleY,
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
          width: optionsSetup.lineWidthY,
          color: optionsSetup.lineColorY
        }
      },
      axisTick: {
        // 刻度
        show: optionsSetup.isShowAxisLineY,
        lineStyle: {
          width: optionsSetup.lineWidthY,
          color: optionsSetup.lineColorY
        }
      },
      splitLine: {
        show: optionsSetup.isShowSplitLineY,
        lineStyle: {
          color: optionsSetup.splitLineColorY,
          width: optionsSetup.splitLineFontWidthY
        }
      }
    }
  ]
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

// 数据处理
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

function staticDataFn(val) {
  const series = options.value.series
  const optionsSetup = props.value!.setup
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  let axis: any[] = []
  let bar: any[] = []
  let line: any[] = []
  for (const i in val) {
    axis[i] = val[i].axis
    bar[i] = val[i].bar
    line[i] = val[i].line
  }
  const legendName: any[] = []
  legendName.push('bar')
  legendName.push('line')
  // x轴
  options.value.xAxis.data = axis
  // series
  for (const i in series) {
    if (series[i].type === 'bar') {
      series[i].name = legendName[i]
      series[i].type = 'bar'
      series[i].barGap = optionsSetup.barGap + '%'
      series[i].data = bar
      series[i].barWidth = optionsSetup.maxWidth
      series[i].barMinHeight = optionsSetup.minHeight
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
      series[i].itemStyle = {
        normal: {
          color: arrColor[i],
          barBorderRadius: optionsSetup.radius
        }
      }
    } else if (series[i].type === 'line') {
      series[i].name = legendName[i]
      series[i].type = 'line'
      series[i].data = line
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
  if (optionsSetup.textRowsBreakAuto) {
    options.value.xAxis.axisLabel = axisLabel
  }
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

function renderingFn(val) {
  const optionsSetup = props.value!.setup
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.xAxis.data = val.xAxis
  const series: any[] = []
  const legendName: any[] = []
  for (const i in val.series) {
    legendName.push(val.series[i].name)
    const obj: any = {}
    if (val.series[i].type === 'bar') {
      obj.name = val.series[i].name
      obj.type = 'bar'
      obj.barGap = optionsSetup.barGap + '%'
      obj.barWidth = optionsSetup.maxWidth
      obj.barMinHeight = optionsSetup.minHeight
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
      obj.itemStyle = {
        normal: {
          color: arrColor[i],
          barBorderRadius: optionsSetup.radius
        }
      }
      obj.data = val.series[i].data
      series.push(obj)
    } else if (val.series[i].type === 'line') {
      obj.name = val.series[i].name
      obj.type = 'line'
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

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

editorOptions()
registerLinkageTarget() // 联动-目标组件逻辑
</script>

<style scoped lang="scss">
.echarts {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
