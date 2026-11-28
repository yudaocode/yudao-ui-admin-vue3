<template>
  <div :style="styleObj">
    <Echart
      ref="myVChart"
      class="overflow-hidden"
      :options="chartOptions"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>

<script lang="ts" setup>
import { cloneDeep } from 'lodash-es'
import { Echart } from '@/components/Echart'
import {
  applyAxisLimit,
  axisLimit
} from '@/views/report/ajreport/dashboard/components/core/charts/axisLimit'
import { axisLabelInterval } from '@/views/report/ajreport/dashboard/components/core/charts/axisLabelInterval'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/useWidget'

defineOptions({ name: 'WidgetBarlinechart' })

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

/** 动态数据按类型生成系列时的模板，同 options 里两个初始系列 */
const SERIES_TEMPLATES: Record<string, any> = {
  bar: { name: '', type: 'bar', yAxisIndex: 0, data: [], itemStyle: { barBorderRadius: null } },
  line: { name: '', type: 'line', yAxisIndex: 1, data: [], itemStyle: {} }
}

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
      type: 'line',
      yAxisIndex: 1,
      data: [],
      itemStyle: {}
    }
  ]
})

/** 竖展示时坐标轴的位置：类目轴底、顶对应左、右，数值轴左、右对应下、上 */
const VERTICAL_POSITION = { bottom: 'left', top: 'right', left: 'bottom', right: 'top' }

/**
 * 竖展示（setup.verticalShow，同柱状图）的配置：类目轴放到左侧，柱、线的两个数值轴分别放到下方、上方，系列按 xAxisIndex 对应；
 * 「X轴设置」仍作用于类目轴，「左Y轴设置」「右Y轴设置」仍分别作用于柱、线的数值轴
 */
const toVerticalOptions = (value) => {
  const categoryAxis = value.xAxis
  return {
    ...value,
    xAxis: value.yAxis.map((axis, index) => ({
      ...axis,
      position: VERTICAL_POSITION[axis.position] || (index === 0 ? 'bottom' : 'top')
    })),
    yAxis: { ...categoryAxis, position: VERTICAL_POSITION[categoryAxis.position] || 'left' },
    series: value.series.map(({ yAxisIndex, ...item }) => ({ ...item, xAxisIndex: yAxisIndex }))
  }
}

/**
 * 竖展示时传给图表的配置，引用与横向时的 options 同步：宿主 Echart（not-merge=auto）换了对象才整体替换。
 * options 换成新对象（改配置、横竖切换）时新建，横竖切换后不残留另一方向的坐标轴；
 * 同一个 options 内部修改（如动态数据定时刷新只换 series）时原地更新，图表合并配置，保留用户切换的图例选中状态
 */
const verticalOptions = shallowRef<Record<string, any>>()
let verticalSource: unknown
watch(
  () => (props.value!.setup.verticalShow ? toVerticalOptions(options.value) : undefined),
  (next) => {
    const source = toRaw(options.value)
    if (!next) {
      verticalOptions.value = undefined
      verticalSource = undefined
      return
    }
    if (!verticalOptions.value || source !== verticalSource) {
      verticalSource = source
      verticalOptions.value = reactive(next)
      return
    }
    const target = verticalOptions.value
    Object.keys(toRaw(target)).forEach((key) => {
      if (!(key in next)) delete target[key]
    })
    Object.assign(target, next)
  },
  { immediate: true }
)
/** 传给图表的配置：没打开竖展示时（含旧大屏）原样传 options */
const chartOptions = computed(() => verticalOptions.value || options.value)

/** 修改图表 options 属性 */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsLine()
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

/** 折线设置 数值设置 */
function setOptionsLine() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  for (const key in series) {
    if (series[key].type === 'line') {
      series[key].symbol = optionsSetup.symbol
      series[key].showSymbol = optionsSetup.markPoint
      series[key].symbolSize = optionsSetup.pointSize
      series[key].smooth = optionsSetup.smoothCurve
      if (optionsSetup.area) {
        series[key].areaStyle = {
          opacity: optionsSetup.areaThickness / 100
        }
      } else {
        series[key].areaStyle = {
          opacity: 0
        }
      }
      series[key].lineStyle = {
        width: optionsSetup.lineWidth
      }
      series[key].itemStyle.borderRadius = optionsSetup.radius
      series[key].label = {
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
  options.value.series = series
}

/** 柱体设置 数值设置 */
function setOptionsBar() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  for (const key in series) {
    if (series[key].type === 'bar') {
      series[key].label = {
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
      series[key].barWidth = optionsSetup.maxWidth
      series[key].barMinHeight = optionsSetup.minHeight
      series[key].itemStyle.barBorderRadius = optionsSetup.radius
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
  if (!customColor) return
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

function staticDataFn(val) {
  // 静态数据固定一柱一线：先恢复成两个模板系列，切换前动态数据生成的多个系列不残留
  options.value.series = [cloneDeep(SERIES_TEMPLATES.bar), cloneDeep(SERIES_TEMPLATES.line)]
  setOptionsLine()
  setOptionsBar()
  const series = options.value.series
  let axis: any[] = []
  let bar: any[] = []
  let line: any[] = []
  for (const i in val) {
    axis[i] = val[i].axis
    bar[i] = val[i].bar
    line[i] = val[i].line
  }
  // x轴
  options.value.xAxis.data = axis
  applyAxisLimit(options.value.xAxis, props.value!.setup.minX, props.value!.setup.maxX)
  // series
  for (const i in series) {
    if (series[i].type === 'bar') {
      series[i].data = bar
    } else {
      series[i].data = line
    }
  }
  const legendName: any[] = []
  legendName.push('bar')
  legendName.push('line')
  const optionsSetup = props.value!.setup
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
  options.value.xAxis.data = val.xAxis
  applyAxisLimit(options.value.xAxis, props.value!.setup.minX, props.value!.setup.maxX)
  // series：按取数结果逐个系列生成，同类型有多个字段（如两柱一线）时各成一个系列，顺序、名称与图例一致；
  // 样式取同类型的模板（柱在左轴、线在右轴），再按配置设置柱体、折线样式。不是柱、线的系列忽略
  const series: any[] = []
  const legendName: any[] = []
  for (const j in val.series) {
    const template = SERIES_TEMPLATES[val.series[j].type]
    if (template) {
      series.push({ ...cloneDeep(template), name: val.series[j].name, data: val.series[j].data })
      legendName.push(val.series[j].name)
    }
  }
  options.value.series = series
  setOptionsLine()
  setOptionsBar()
  const optionsSetup = props.value!.setup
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
