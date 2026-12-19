<script lang="ts" setup>
import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { axisLabelInterval } from '@/views/report/ajreport/dashboard/components/core/charts/axis'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetHeatmap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  title: {
    text: '',
    left: 'center',
    textStyle: {
      color: '#fff'
    }
  },
  tooltip: {
    position: 'top',
    show: true,
    textStyle: {}
  },
  grid: {
    height: '90%',
    width: '90%',
    top: 10,
    left: 20
  },
  xAxis: {
    name: '',
    type: 'category',
    axisLabel: {
      show: true,
      color: '#0f0'
    },
    data: [],
    splitArea: {
      show: false
    },
    nameTextStyle: {
      color: '',
      fontSize: 14
    }
  },
  yAxis: {
    name: '',
    type: 'category',
    axisLabel: {
      show: true,
      color: '#0f0'
    },
    data: [],
    splitArea: {
      show: false
    },
    nameTextStyle: {
      color: '',
      fontSize: 14
    }
  },
  visualMap: {
    show: true,
    min: 0,
    max: 5000,
    calculable: true,
    orient: 'horizontal',
    left: 'center',
    bottom: 0,
    inRange: {
      color: []
    },
    textStyle: {
      fontSize: 14,
      color: '#fff'
    }
  },
  series: [
    {
      name: '',
      type: 'heatmap',
      data: [],
      label: {
        show: false,
        fontSize: 16
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }
  ]
})

/** 按当前配置刷新图表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsX()
  setOptionsY()
  setOptionsSeries()
  setOptionsMargin()
  setOptionsVisualMap()
  setOptionsTooltip()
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
    max: optionsSetup.maxX !== '' ? optionsSetup.maxX : null,
    min: optionsSetup.minX !== '' ? optionsSetup.minX : null,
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
  const yAxis = {
    max: optionsSetup.maxY !== '' ? optionsSetup.maxY : null,
    min: optionsSetup.minY !== '' ? optionsSetup.minY : null,
    type: 'category',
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

/** 数值设定 */
function setOptionsSeries() {
  const optionsSetup = props.value!.setup
  const label = {
    show: optionsSetup.isShow,
    position: optionsSetup.fontPosition,
    distance: optionsSetup.fontDistance,
    fontSize: optionsSetup.fontSize,
    color: optionsSetup.fontColor,
    fontWeight: optionsSetup.fontWeight,
    fontStyle: optionsSetup.fontStyle,
    fontFamily: optionsSetup.fontFamily
  }
  options.value.series[0].label = label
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

/** tooltip 设置 */
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    trigger: 'item',
    position: 'top',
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
    },
    // 格子的 x、y 是类目序号（见 toHeatmapCell），提示按序号取回类目名。
    // ECharts 把返回的字符串当 HTML 显示，类目名、数值来自数据，按文字编码后再拼接，只有换行是标签
    formatter: function (params) {
      if (params.value.length > 1) {
        const text = (value) => echarts.format.encodeHTML(String(value))
        const xName = options.value.xAxis.data[params.data[0]]
        const yName = options.value.yAxis.data[params.data[1]]
        return (
          '坐标：' + text(xName) + ',' + text(yName) + '<br/>' + '数值：' + text(params.data[2])
        )
      }
    }
  }
  options.value.tooltip = tooltip
}

/** 图设置 */
function setOptionsVisualMap() {
  const optionsSetup = props.value!.setup
  const visualMap = {
    show: optionsSetup.isShowLegend,
    type: optionsSetup.visualMapType,
    min: optionsSetup.dataMin,
    max: optionsSetup.dataMax,
    calculable: true,
    inRange: {
      color: optionsSetup.legendColorList.map((x) => x.color)
    },
    left: optionsSetup.lateralPosition,
    top: optionsSetup.longitudinalPosition,
    bottom: optionsSetup.longitudinalPosition,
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
  options.value.visualMap = visualMap
}

/** 数据解析 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

/** 去重 */
function setUnique(arr) {
  let newArr: any[] = []
  arr.forEach((item) => (newArr.includes(item) ? '' : newArr.push(item)))
  return newArr
}

/**
 * 热力图的一格：x、y 换成在各自类目列表里的序号。
 * 类目轴上 ECharts 把字符串按类目名查找，数字却直接当序号：数值型坐标（如小时 9、星期 2）会画到别的格子或越界不画。
 * 按传给轴的同一份去重类目定位，字符串、数字坐标都落在自己的类目上
 */
function toHeatmapCell(xAxisList: any[], yAxisList: any[], x, y, value) {
  return [xAxisList.indexOf(x), yAxisList.indexOf(y), value]
}

/** 静态数据的行：数组，或编辑框里的 JSON 数组字符串；空串、无法解析、不是数组时没有行，不是对象的项跳过 */
function toStaticRows(val): Record<string, any>[] {
  let rows = val
  if (typeof val === 'string') {
    try {
      rows = JSON.parse(val)
    } catch {
      rows = []
    }
  }
  return Array.isArray(rows) ? rows.filter((item) => item && typeof item === 'object') : []
}

/** 渲染静态数据 */
function staticDataFn(val) {
  const rows = toStaticRows(val)
  const xAxisList = setUnique(rows.map((item) => item.axis))
  const yAxisList = setUnique(rows.map((item) => item.yaxis))
  options.value.xAxis.data = xAxisList
  options.value.yAxis.data = yAxisList
  options.value.series[0].data = rows.map((item) =>
    toHeatmapCell(xAxisList, yAxisList, item.axis, item.yaxis, item.num)
  )
}

/** 动态数据：坐标轴、格子不是数组（如字段用途不是热力图的坐标格式）时按没有数据，不是数组的格子跳过 */
function renderingFn(val) {
  const xAxis = Array.isArray(val?.xAxis) ? val.xAxis : []
  const yAxis = Array.isArray(val?.yAxis) ? val.yAxis : []
  const series = Array.isArray(val?.series) ? val.series.filter(Array.isArray) : []
  options.value.xAxis.data = xAxis
  options.value.yAxis.data = yAxis
  options.value.series[0].data = series.map((item) =>
    toHeatmapCell(xAxis, yAxis, item[0], item[1], item[2])
  )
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
