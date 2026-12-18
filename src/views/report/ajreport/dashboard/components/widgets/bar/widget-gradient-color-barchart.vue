<script lang="ts" setup>
import { Echart } from '@/components/echart'
import echarts from '@/plugins/echarts'
import {
  applyAxisLimit,
  axisLabelInterval
} from '@/views/report/ajreport/dashboard/components/core/charts/axis'
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import ClickActionDialog from '@/views/report/ajreport/dashboard/components/core/linkage/click-action-dialog.vue'

defineOptions({ name: 'WidgetGradientColorBarchart' }) //渐变色，参考https://www.makeapie.com/editor.html?c=x0oZWoncE

const props = defineProps(widgetProps)
const {
  optionsStyle,
  styleObj,
  registerChartLinkage,
  clickDialogUrl,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })
const myVChart = ref<InstanceType<typeof Echart>>() // 宿主 Echart；联动源经它的 chart 绑定点击

const options = ref<any>({
  title: {
    text: '',
    x: 'center',
    y: '4%',
    textStyle: {
      color: '#fff',
      fontSize: '22'
    },
    subtextStyle: {
      color: '#90979c',
      fontSize: '16'
    }
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow'
    }
  },
  grid: {
    top: '15%',
    right: '3%',
    left: '5%',
    bottom: '12%'
  },
  legend: {
    textStyle: {
      color: '#fff'
    }
  },
  xAxis: {
    type: 'category',
    data: [],
    axisLine: {
      lineStyle: {
        color: 'rgba(255,255,255,0.12)'
      }
    },
    axisLabel: {
      margin: 10,
      color: '#e2e9ff',
      textStyle: {
        fontSize: 14
      }
    }
  },
  yAxis: {
    name: '',
    axisLabel: {
      formatter: '{value}',
      color: '#e2e9ff'
    },
    axisLine: {
      show: false,
      lineStyle: {
        color: 'rgba(255,255,255,0)'
      }
    },
    splitLine: {
      lineStyle: {
        color: 'rgba(255,255,255,0.12)'
      }
    }
  },
  series: [
    {
      type: 'bar',
      data: [5000, 2600, 1300, 1300, 1250, 1500],
      barWidth: '20px',
      itemStyle: {
        normal: {
          color: new echarts.graphic.LinearGradient(
            0,
            0,
            0,
            1,
            [
              {
                offset: 0,
                color: 'rgba(0,244,255,1)' // 0% 处的颜色
              },
              {
                offset: 1,
                color: 'rgba(0,77,167,1)' // 100% 处的颜色
              }
            ],
            false
          ),
          shadowColor: 'rgba(0,160,221,1)',
          //模糊细数
          shadowBlur: 4
        }
      },
      label: {
        normal: {
          show: true,
          position: ['-10', '-30'],
          distance: 1,
          formatter: '{a|{c}}',
          rich: {
            a: {
              fontSize: 15,
              color: '#fff',
              align: 'center'
            }
          }
        }
      }
    }
  ]
})

/** 修改图表 options 属性 */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsTop()
  setOptionsTooltip()
  setOptionsMargin()
  setOptionsColor()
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

/** 数值设定 or 柱体设置 */
function setOptionsTop() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  if (series[0].type === 'bar') {
    series[0].barGap = optionsSetup.barGap + '%'
    series[0].barMinHeight = optionsSetup.minHeight
    series[0].label = {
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
    series[0].barWidth = optionsSetup.maxWidth
    //柱体背景属性
    series[0].showBackground = optionsSetup.isShowBackground
    series[0].backgroundStyle = {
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

/** tooltip 提示语设置 */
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

/** 渐变色 */
function setOptionsColor() {
  const optionsSetup = props.value!.setup
  const itemStyle = options.value.series[0]['itemStyle']
  let normal: any = {}
  if (optionsSetup.verticalShow) {
    normal = {
      color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
        {
          offset: 0,
          color: optionsSetup.bar0color // 0% 处的颜色
        },
        {
          offset: 1,
          color: optionsSetup.bar100color // 100% 处的颜色
        }
      ]),
      barBorderRadius: optionsSetup.radius, //圆角
      shadowColor: optionsSetup.shadowColor, // 阴影颜色
      shadowBlur: optionsSetup.shadowBlur //模糊系数
    }
  } else {
    normal = {
      color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [
        {
          offset: 0,
          color: optionsSetup.bar0color // 0% 处的颜色
        },
        {
          offset: 1,
          color: optionsSetup.bar100color // 100% 处的颜色
        }
      ]),
      barBorderRadius: optionsSetup.radius, //圆角
      shadowColor: optionsSetup.shadowColor, // 阴影颜色
      shadowBlur: optionsSetup.shadowBlur //模糊系数
    }
  }
  itemStyle['normal'] = normal
}

/** 数据解析 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : dynamicDataFn(optionsData.refreshTime)
}

/** 静态数据 */
function staticDataFn(val) {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  let axis: any[] = []
  let data: any[] = []
  for (const i in val) {
    axis[i] = val[i].axis
    data[i] = val[i].data
  }
  // 根据图表的宽度 x轴的字体大小、长度来估算X轴的label能展示多少个字
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / axis.length / optionsSetup.textFontSizeX) as any)
  const axisLabel = {
    show: true,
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
  applyAxisLimit(options.value.xAxis, optionsSetup.minX, optionsSetup.maxX)
  applyAxisLimit(options.value.yAxis, optionsSetup.minY, optionsSetup.maxY)
  if (series[0].type === 'bar') {
    series[0].data = data
  }
}

/** 动态数据 */
function dynamicDataFn(refreshTime) {
  const optionsSetup = props.value!.setup
  const optionsData = props.value!.data
  loadDynamicData(optionsData.dynamicData, refreshTime, (res) => renderingFn(optionsSetup, res))
}

/** 渲染动态数据 */
function renderingFn(optionsSetup, val) {
  // 根据图表的宽度 x轴的字体大小、长度来估算X轴的label能展示多少个字
  const xAxisDataLength = val.length !== 0 ? val.xAxis.length : 1
  const rowsNum =
    optionsSetup.textRowsNum !== ''
      ? optionsSetup.textRowsNum
      : parseInt((optionsStyle.value.width / xAxisDataLength / optionsSetup.textFontSizeX) as any)
  const axisLabel = {
    show: true,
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
  const series = options.value.series
  if (series[0].type === 'bar') {
    series[0].data = val.series[0].data
  }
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
  registerChartLinkage(myVChart) // 联动-源组件逻辑（需要 myVChart 的 chart，所以放在 mounted）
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
    <!-- 点击动作「弹窗」 -->
    <ClickActionDialog v-model:url="clickDialogUrl" />
  </div>
</template>
