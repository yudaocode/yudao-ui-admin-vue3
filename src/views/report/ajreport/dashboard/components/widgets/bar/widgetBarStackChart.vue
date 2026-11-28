<template>
  <div :style="styleObj">
    <Echart
      v-if="vChartVisible"
      ref="myVChart"
      class="overflow-hidden"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>

<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import { applyAxisLimit } from '@/views/report/ajreport/dashboard/components/core/charts/axisLimit'
import { getStackSeriesData } from '@/views/report/ajreport/dashboard/components/core/charts/chartData'
import { axisLabelInterval } from '@/views/report/ajreport/dashboard/components/core/charts/axisLabelInterval'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/useWidget'

defineOptions({ name: 'WidgetBarStackChart' })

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

const vChartVisible = ref(true)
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
      name: '',
      type: 'bar',
      barGap: '0%',
      itemStyle: {
        barBorderRadius: null
      }
    }
  ]
})

/** 修改图表 options 属性 */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsTooltip()
  setOptionsMargin()
  setOptionsLegend()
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
  const yAxis = {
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

/** tooltip 提示语设置，鼠标放置显示 */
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
  // 图例倒序：只倒图例的显示顺序，系列（堆叠顺序、颜色）不变；没配置的老大屏同原来
  if (optionsSetup.legendReverse) {
    options.value.legend['data'] = [...options.value.legend['data']].reverse()
  }
}

/** 数据解析 */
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

/** 去重 */
function setUnique(arr) {
  let newArr: any[] = []
  arr.forEach((item) => {
    return newArr.includes(item) ? '' : newArr.push(item)
  })
  return newArr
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

/** 静态数据 */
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
  const legendName: any[] = []
  for (const i in val) {
    xAxisList[i] = val[i].axis
    yAxisList[i] = val[i].name
  }
  xAxisList = setUnique(xAxisList)
  yAxisList = setUnique(yAxisList)
  for (const i in yAxisList) {
    // 没有该名称 × x 轴组合的数据时补 0；打开「缺值显示为空」时为空（显式填写的 0 不变）
    const data = new Array(xAxisList.length).fill(optionsSetup.missingAsEmpty ? null : 0)
    for (const j in xAxisList) {
      for (const k in val) {
        if (val[k].name === yAxisList[i]) {
          if (val[k].axis === xAxisList[j]) {
            data[j] = val[k].data
          }
        }
      }
    }
    series.push({
      name: yAxisList[i],
      type: 'bar',
      data: data,
      barGap: optionsSetup.barGap + '%',
      barMinHeight: optionsSetup.minHeight,
      stack: getStackStyle(),
      barWidth: optionsSetup.maxWidth,
      label: {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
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
    legendName.push(yAxisList[i])
  }
  options.value.series = series
  // 根据图表的宽度 x轴的字体大小、长度来估算X轴的label能展示多少个字
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / xAxisList.length / optionsSetup.textFontSizeX) as any)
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
        if (!(i % rowsNum)) str += '\n'
      }
      return str
    }
  }
  if (optionsSetup.verticalShow) {
    options.value.xAxis.data = []
    options.value.yAxis.data = xAxisList
    options.value.xAxis.type = 'value'
    options.value.yAxis.type = 'category'
  } else {
    options.value.xAxis.data = xAxisList
    options.value.yAxis.data = []
    options.value.xAxis.type = 'category'
    options.value.yAxis.type = 'value'
    if (optionsSetup.textRowsBreakAuto) {
      options.value.xAxis.axisLabel = axisLabel
    }
  }
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  applyAxisLimit(options.value.yAxis, optionsSetup.minY, optionsSetup.maxY)
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

/** 动态数据 */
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
    if (val.series[i].type === 'bar') {
      series.push({
        name: val.series[i].name,
        type: 'bar',
        data: getStackSeriesData(val.series[i], optionsSetup.missingAsEmpty),
        barGap: optionsSetup.barGap + '%',
        barMinHeight: optionsSetup.minHeight,
        stack: getStackStyle(),
        barWidth: optionsSetup.maxWidth,
        label: {
          show: optionsSetup.isShow,
          position: optionsSetup.fontPosition,
          distance: optionsSetup.fontDistance,
          fontSize: optionsSetup.fontSize,
          color: optionsSetup.fontColor,
          fontWeight: optionsSetup.fontWeight,
          formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
          fontStyle: optionsSetup.fontStyle,
          fontFamily: optionsSetup.fontFamily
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
    legendName.push(val.series[i].name)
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
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  applyAxisLimit(options.value.yAxis, optionsSetup.minY, optionsSetup.maxY)

  options.value.series = series
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
  vChartVisible.value = false
  nextTick(() => {
    vChartVisible.value = true
  })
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
