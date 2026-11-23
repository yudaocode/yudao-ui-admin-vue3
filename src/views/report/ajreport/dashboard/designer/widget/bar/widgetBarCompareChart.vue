<!--
 * @Descripttion: 大屏报表设计器-动态组件
 * @Author: qianming
 * @Date: 2021-8-24 16:38:27
 * @LastEditors: qianming
 * @LastEditTime: 2023-11-21 17:38:44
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
// TODO @AI：优化代码；DONE：V4 改成 <script setup>，取数、定时刷新和联动目标走共用的 support/useWidget.ts；图表配置的拼装（含 axisLimit 轴界、堆叠、双 Y 轴、对比图）逐段照搬，配置对象何时整体替换、何时原地修改（决定宿主 Echart 合并还是重建）与改前一致
// TODO @AI：uncoss
import { Echart } from '@/components/Echart'
import { axisLimit } from '@/views/report/ajreport/dashboard/designer/support/axisLimit'
import { useWidget } from '@/views/report/ajreport/dashboard/designer/support/useWidget'

defineOptions({ name: 'WidgetBarCompareChart' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  title: {
    //text: '柱状对比图',
    x: 'center',
    textStyle: {
      color: '#ffffff'
    }
  },
  //边距
  grid: [
    {
      //左
      show: false, //边框线
      left: '4%',
      top: 60,
      bottom: 10,
      containLabel: true,
      width: '40%'
    },
    {
      //中间字体位置
      show: false,
      left: '50.5%',
      top: 60,
      bottom: 25,
      width: '0%'
    },
    {
      //右
      show: false,
      right: '4%',
      top: 60,
      bottom: 10,
      containLabel: true,
      width: '40%'
    }
  ],
  //图例
  legend: {
    textStyle: {
      color: '#fff',
      textAlign: 'center'
    }
    //itemGap:80,
    //itemWidth: 0
  },
  xAxis: [
    {
      // 左
      splitNumber: 2,
      show: true,
      type: 'value',
      inverse: true,
      axisLine: {
        //底分割线
        show: false
      },
      axisTick: {
        show: false
      },
      position: 'bottom',
      axisLabel: {
        // x轴
        show: true,
        textStyle: {
          color: '#ffffff',
          fontSize: 12
        }
      },
      splitLine: {
        // 竖分割线
        show: true,
        lineStyle: {
          color: '#57617f',
          width: 1,
          type: 'solid'
        }
      }
    },
    {
      gridIndex: 1,
      show: false
    },
    {
      // 右
      gridIndex: 2,
      show: true,
      type: 'value',
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      position: 'bottom',
      axisLabel: {
        show: true,
        textStyle: {
          color: '#ffffff',
          fontSize: 12
        }
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: '#57617f',
          width: 1,
          type: 'solid'
        }
      }
    }
  ],
  yAxis: [
    {
      type: 'category',
      inverse: true,
      position: 'right',
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      axisLabel: {
        show: false
      },
      data: []
    },
    {
      //处理轴数据
      gridIndex: 1,
      type: 'category',
      inverse: true,
      position: 'left',
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      axisLabel: {
        show: true,
        textStyle: {
          align: 'center',
          color: '#ffffff',
          fontSize: 14
        }
      },
      data: []
    },
    {
      gridIndex: 2,
      type: 'category',
      inverse: true,
      position: 'left',
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      axisLabel: {
        show: false
      }
    }
  ],
  series: [
    {
      name: '',
      type: 'bar',
      barGap: 20,
      barWidth: 15,
      label: {
        normal: {
          show: true,
          color: 'red',
          position: 'insideLeft',
          textStyle: {
            color: '#ffffff'
          }
        },
        emphasis: {
          show: false
        }
      },
      itemStyle: {
        normal: {
          color: '#36c5e7',
          barBorderRadius: [8, 0, 0, 8]
        },
        emphasis: {
          show: false
        }
      },
      data: []
    },
    {
      name: '',
      type: 'bar',
      barGap: 20,
      barWidth: 15,
      xAxisIndex: 2,
      yAxisIndex: 2,
      label: {
        normal: {
          show: true,
          color: 'red',
          position: 'insideRight',
          textStyle: {
            color: '#ffffff'
          }
        }
      },
      itemStyle: {
        normal: {
          color: '#e68b55',
          barBorderRadius: [0, 8, 8, 0]
        },
        emphasis: {
          show: false
        }
      },
      data: []
    }
  ]
})

// 修改图标options属性
function editorOptions() {
  setOptionsTitle()
  setOptionsXLeft()
  setOptionsXRight()
  setOptionsY()
  setOptionsTop()
  setOptionsTooltip()
  setOptionsGrid()
  setOptionsLegend()
  setOptionsColor()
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

// 左X轴设置
function setOptionsXLeft() {
  const optionsSetup = props.value!.setup
  const xAxisLeft = {
    max: axisLimit(optionsSetup.maxXLeft),
    splitNumber: optionsSetup.splitNumberXLeft,
    type: 'value',
    show: optionsSetup.isShowXLeft,
    inverse: true,
    position: 'bottom',
    axisLabel: {
      // x轴
      show: optionsSetup.isShowAxisLabelXLeft,
      //interval: optionsSetup.textIntervalXLeft,
      textStyle: {
        color: optionsSetup.textColorXLeft,
        fontSize: optionsSetup.textFontSizeXLeft,
        fontWeight: optionsSetup.textFontWeightXLeft,
        fontStyle: optionsSetup.textFontStyleXLeft,
        fontFamily: optionsSetup.textFontFamilyXLeft
      }
    },
    //X轴线
    axisLine: {
      show: optionsSetup.isShowAxisLineXLeft,
      lineStyle: {
        color: optionsSetup.lineColorXLeft,
        width: optionsSetup.lineWidthXLeft
      }
    },
    // X轴刻度线
    axisTick: {
      show: optionsSetup.isShowAxisLineXLeft,
      lineStyle: {
        color: optionsSetup.lineColorXLeft,
        width: optionsSetup.lineWidthXLeft
      }
    },
    splitLine: {
      // 分割线
      show: optionsSetup.isShowSplitLineXLeft,
      lineStyle: {
        color: optionsSetup.splitLineColorXLeft,
        width: optionsSetup.splitLineWidthXLeft,
        type: 'solid'
      }
    }
  }
  options.value.xAxis[0] = xAxisLeft
}

// 右X轴设置
function setOptionsXRight() {
  const optionsSetup = props.value!.setup
  const xAxisRight = {
    max: axisLimit(optionsSetup.maxXRight),
    gridIndex: 2,
    splitNumber: optionsSetup.splitNumberXRight,
    show: optionsSetup.isShowXRight,
    type: 'value',
    position: 'bottom',
    axisLabel: {
      // x轴
      show: optionsSetup.isShowAxisLabelXRight,
      textStyle: {
        color: optionsSetup.textColorXRight,
        fontSize: optionsSetup.textFontSizeXRight,
        fontWeight: optionsSetup.textFontWeightXRight,
        fontStyle: optionsSetup.textFontStyleXRight,
        fontFamily: optionsSetup.textFontFamilyXRight
      }
    },
    axisLine: {
      //X轴线
      show: optionsSetup.isShowAxisLineXRight,
      lineStyle: {
        color: optionsSetup.lineColorXRight,
        width: optionsSetup.lineWidthXRight
      }
    },
    axisTick: {
      show: optionsSetup.isShowAxisLineXRight,
      lineStyle: {
        color: optionsSetup.lineColorXRight,
        width: optionsSetup.lineWidthXRight
      }
    },
    splitLine: {
      // 分割线
      show: optionsSetup.isShowSplitLineXRight,
      lineStyle: {
        color: optionsSetup.splitLineColorXRight,
        width: optionsSetup.splitLineWidthXRight,
        type: 'solid'
      }
    }
  }
  options.value.xAxis[2] = xAxisRight
}

// Y轴设置
function setOptionsY() {
  const optionsSetup = props.value!.setup
  const yAxis = {
    //处理轴数据
    gridIndex: 1,
    type: 'category',
    inverse: true,
    show: true,
    axisLabel: {
      show: optionsSetup.isShowAxisLabelY,
      interval: optionsSetup.textIntervalY,
      textStyle: {
        align: 'center',
        color: optionsSetup.textColorY,
        fontSize: optionsSetup.textFontSizeY,
        fontWeight: optionsSetup.textFontWeightY,
        fontStyle: optionsSetup.textFontStyleY,
        fontFamily: optionsSetup.textFontFamilyY
      }
    },
    axisLine: {
      show: false
    },
    axisTick: {
      show: false
    }
  }
  options.value.yAxis[1] = yAxis
}

// 数值设定、柱体设置
function setOptionsTop() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  series[0].label = {
    normal: {
      show: optionsSetup.isShow,
      position: 'insideLeft',
      textStyle: {
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.dataColor,
        fontWeight: optionsSetup.fontWeight
      }
    },
    emphasis: {
      show: false
    }
  }
  series[1].label = {
    normal: {
      show: optionsSetup.isShow,
      color: 'red',
      position: 'insideRight',
      textStyle: {
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.dataColor,
        fontWeight: optionsSetup.fontWeight
      }
    },
    emphasis: {
      show: false
    }
  }
  for (const key in series) {
    series[key].barWidth = optionsSetup.maxWidth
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
  options.value.series = series
}

// tooltip 提示语设置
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
function setOptionsGrid() {
  const optionsSetup = props.value!.setup
  const grid = [
    {
      //左
      show: optionsSetup.frameLineLeft,
      borderColor: optionsSetup.borderColorLeft,
      borderWidth: optionsSetup.borderWidthLeft,
      left: optionsSetup.marginLeftRight,
      top: optionsSetup.marginTop,
      bottom: optionsSetup.marginBottom,
      containLabel: true,
      width: '40%'
    },
    {
      //中间字体位置
      show: false,
      left: '51%',
      top: optionsSetup.marginTop,
      bottom: optionsSetup.marginBottom + 15,
      width: '0%'
    },
    {
      //右
      show: optionsSetup.frameLineRight,
      borderColor: optionsSetup.borderColorRight,
      borderWidth: optionsSetup.borderWidthRight,
      right: optionsSetup.marginLeftRight,
      top: optionsSetup.marginTop,
      bottom: optionsSetup.marginBottom,
      containLabel: true,
      width: '40%'
    }
  ]
  options.value.grid = grid
}

// 图例操作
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
  if (null == legendName || legendName == '') {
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

// 颜色修改、圆角修改
function setOptionsColor() {
  const optionsSetup = props.value!.setup
  const customColor = optionsSetup.customColor
  if (!customColor) return
  const itemStyleLeft = {
    normal: {
      color: customColor[0].color,
      barBorderRadius: [optionsSetup.radius, 0, 0, optionsSetup.radius]
    },
    emphasis: {
      show: false
    }
  }
  const itemStyleRight = {
    normal: {
      color: customColor[1].color,
      barBorderRadius: [0, optionsSetup.radius, optionsSetup.radius, 0]
    },
    emphasis: {
      show: false
    }
  }
  options.value.series[0].itemStyle = itemStyleLeft
  options.value.series[1].itemStyle = itemStyleRight
}

// 数据解析
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsSetup = props.value!.setup
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType == 'staticData'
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

//静态数据
function staticDataFn(val) {
  //数据
  let xAxisList: any[] = []
  let yAxisList: any[] = []
  let arrayList: any[] = []
  const legendName: any[] = []
  for (const i in val) {
    xAxisList[i] = val[i].axis
    yAxisList[i] = val[i].name
  }
  xAxisList = setUnique(xAxisList)
  yAxisList = setUnique(yAxisList)
  for (const i in yAxisList) {
    const data = new Array(xAxisList.length).fill(0)
    for (const j in xAxisList) {
      for (const k in val) {
        if (val[k].name == yAxisList[i]) {
          if (val[k].axis == xAxisList[j]) {
            data[j] = val[k].data
          }
        }
      }
    }
    arrayList.push({
      name: yAxisList[i],
      data: data
    })
    legendName.push(yAxisList[i])
  }
  options.value.series[0]['name'] = arrayList[0].name
  options.value.series[0]['data'] = arrayList[0].data
  options.value.series[1]['name'] = arrayList[1].name
  options.value.series[1]['data'] = arrayList[1].data
  options.value.yAxis[1]['data'] = xAxisList
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

// 动态数据
function renderingFn(_optionsSetup, val) {
  const legendName: any[] = []
  options.value.yAxis[1]['data'] = val.xAxis
  if (val.series[0].type == 'bar') {
    options.value.series[0]['name'] = val.series[0].name
    options.value.series[0]['data'] = val.series[0].data
    options.value.series[1]['name'] = val.series[1].name
    options.value.series[1]['data'] = val.series[1].data
    legendName.push(val.series[0].name)
    legendName.push(val.series[1].name)
  }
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
})
</script>

<style scoped lang="scss">
.echarts {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
