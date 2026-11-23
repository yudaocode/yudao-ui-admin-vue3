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
// TODO @AI：优化代码；DONE：V3 改成 <script setup>，取数、定时刷新、联动源（图表点击）和联动目标走共用的 support/useWidget.ts；图表配置的拼装逐段照搬，配置对象何时整体替换、何时原地修改（决定宿主 Echart 合并还是重建）与改前一致
// TODO @AI：uncoss
import { Echart } from '@/components/Echart'
import { useWidget } from '@/views/report/ajreport/dashboard/designer/support/useWidget'

defineOptions({ name: 'widgetHeatmap' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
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

// 修改图标options属性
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

// 数值设定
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

// tooltip 设置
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
    formatter: function (params) {
      if (params.value.length > 1) {
        return (
          '坐标：' + params.data[0] + ',' + params.data[1] + '<br/>' + '数值：' + params.data[2]
        )
      }
    }
  }
  options.value.tooltip = tooltip
}

// 图设置
function setOptionsVisualMap() {
  const optionsSetup = props.value!.setup
  const visualMap = {
    show: optionsSetup.isShowLegend,
    type: optionsSetup.visualMapType,
    min: optionsSetup.dataMin,
    max: optionsSetup.dataMax,
    calculable: true,
    inRange: {
      color: optionsSetup.legendColorList.map((x) => {
        return x.color
      })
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

function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

//去重
function setUnique(arr) {
  let newArr: any[] = []
  arr.forEach((item) => {
    return newArr.includes(item) ? '' : newArr.push(item)
  })
  return newArr
}

function staticDataFn(val) {
  const data: any[] = []
  let xAxisList: any[] = []
  let yAxisList: any[] = []
  for (const i in val) {
    xAxisList[i] = val[i].axis
    yAxisList[i] = val[i].yaxis
    data[i] = [val[i].axis, val[i].yaxis, val[i].num]
  }
  xAxisList = setUnique(xAxisList)
  yAxisList = setUnique(yAxisList)
  options.value.xAxis.data = xAxisList
  options.value.yAxis.data = yAxisList
  options.value.series[0].data = data
}

function renderingFn(val) {
  options.value.xAxis.data = val.xAxis
  options.value.yAxis.data = val.yAxis
  options.value.series[0].data = val.series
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
