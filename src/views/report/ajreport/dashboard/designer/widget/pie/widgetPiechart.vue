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
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/designer/support/useWidget'

defineOptions({ name: 'WidgetPiechart' })

// widgetIndex：当前组件在工作区 widgets 中的索引（作为联动源时 linkageLogic 用它取联动配置；AJ 原版漏声明，点击扇区会报错）。
const props = defineProps(widgetProps)
const {
  styleObj,
  registerChartLinkage,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })
const myVChart = ref() // 宿主 Echart；联动源经它的 chart 绑定点击

const options = ref<any>({
  title: {
    text: '',
    left: 'center',
    textStyle: {
      color: '#fff'
    }
  },
  legend: {
    orient: 'vertical',
    left: 'left',
    textStyle: {
      color: '#fff'
    }
  },
  series: [
    {
      type: 'pie',
      radius: '50%',
      data: [],
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }
  ]
})

// 修改图标options属性
function editorOptions() {
  setOptionsTitle()
  setOptionsTooltip()
  setOptionsLegend()
  setOptionsColor()
  setOptionsData()
}

// 标题设置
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

// 提示语设置 tooltip
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    trigger: 'item',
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
    }
  }
  options.value.tooltip = tooltip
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

// 图例颜色修改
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

function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType == 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

function staticDataFn(val) {
  const staticData = typeof val == 'string' ? JSON.parse(val) : val
  const optionsSetup = props.value!.setup
  const numberValue = optionsSetup.numberValue ? '\n{c}' : ''
  const percentage = optionsSetup.percentage ? '\n({d}%)' : ''
  const series = {
    type: 'pie',
    center: ['50%', '50%'],
    left: optionsSetup.left,
    top: optionsSetup.top,
    right: optionsSetup.right,
    bottom: optionsSetup.bottom,
    radius: [optionsSetup.innerNumber + '%', optionsSetup.outerNumber + '%'],
    clockwise: optionsSetup.clockwise,
    startAngle: optionsSetup.startAngle,
    minAngle: optionsSetup.minAngle,
    minShowLabelAngle: optionsSetup.minShowLabelAngle,
    percentPrecision: optionsSetup.percentPrecision,
    // echarts v5.0.0开始支持
    itemStyle: {
      borderRadius: [optionsSetup.borderRadius + '%', optionsSetup.borderRadius + '%']
    },
    // 高亮的扇区
    emphasis: {
      label: {
        show: optionsSetup.isShowEmphasisLabel,
        color:
          optionsSetup.emphasisLabelFontColor == '' ? null : optionsSetup.EmphasisLabelFontColor,
        fontSize: optionsSetup.emphasisLabelFontSize,
        fontWeight: optionsSetup.emphasisLabelFontWeight,
        fontStyle: optionsSetup.emphasisLabelFontStyle,
        fontFamily: optionsSetup.emphasisLabelFontFamily
      },
      // 视觉引导线
      labelLine: {
        show: false
      },
      // 色块描边
      itemStyle: {
        borderColor: optionsSetup.borderColor == '' ? 'inherit' : optionsSetup.borderColor,
        borderWidth: optionsSetup.borderWidth,
        borderType: optionsSetup.borderType,
        shadowBlur: optionsSetup.shadowBlur,
        shadowColor: optionsSetup.shadowColor
      }
    },
    label: {
      show: optionsSetup.isShow,
      position: optionsSetup.position,
      rotate: optionsSetup.rotate,
      formatter: `{b}${numberValue}${percentage}`,
      padding: optionsSetup.padding,
      fontSize: optionsSetup.fontSize,
      color: optionsSetup.fontColor == '' ? 'inherit' : optionsSetup.fontColor,
      fontWeight: optionsSetup.fontWeight,
      fontStyle: optionsSetup.fontStyle,
      fontFamily: optionsSetup.fontFamily
    },
    labelLine: {
      show: optionsSetup.isShowLabelLine,
      length: optionsSetup.labelLineLength,
      length2: optionsSetup.labelLineLength2,
      smooth: optionsSetup.labelLineSmooth,
      lineStyle: {
        color: optionsSetup.lineStyleColor == '' ? null : optionsSetup.lineStyleColor,
        width: optionsSetup.lineStyleWidth,
        type: optionsSetup.lineStyleType
      }
    },
    data: staticData
  }
  options.value.series[0] = series
}

function renderingFn(val) {
  const optionsSetup = props.value!.setup
  const numberValue = optionsSetup.numberValue ? '\n{c}' : ''
  const percentage = optionsSetup.percentage ? '\n({d}%)' : ''
  const series = {
    type: 'pie',
    center: ['50%', '50%'],
    left: optionsSetup.left,
    top: optionsSetup.top,
    right: optionsSetup.right,
    bottom: optionsSetup.bottom,
    radius: [optionsSetup.innerNumber + '%', optionsSetup.outerNumber + '%'],
    clockwise: optionsSetup.clockwise,
    startAngle: optionsSetup.startAngle,
    minAngle: optionsSetup.minAngle,
    minShowLabelAngle: optionsSetup.minShowLabelAngle,
    percentPrecision: optionsSetup.percentPrecision,
    // echarts v5.0.0开始支持
    itemStyle: {
      borderRadius: [optionsSetup.borderRadius + '%', optionsSetup.borderRadius + '%']
    },
    // 高亮的扇区
    emphasis: {
      label: {
        show: optionsSetup.isShowEmphasisLabel,
        color:
          optionsSetup.emphasisLabelFontColor == '' ? null : optionsSetup.EmphasisLabelFontColor,
        fontSize: optionsSetup.emphasisLabelFontSize,
        fontWeight: optionsSetup.emphasisLabelFontWeight,
        fontStyle: optionsSetup.emphasisLabelFontStyle,
        fontFamily: optionsSetup.emphasisLabelFontFamily
      },
      // 视觉引导线
      labelLine: {
        show: false
      },
      // 色块描边
      itemStyle: {
        borderColor: optionsSetup.borderColor == '' ? 'inherit' : optionsSetup.borderColor,
        borderWidth: optionsSetup.borderWidth,
        borderType: optionsSetup.borderType,
        shadowBlur: optionsSetup.shadowBlur,
        shadowColor: optionsSetup.shadowColor
      }
    },
    label: {
      show: optionsSetup.isShow,
      position: optionsSetup.position,
      rotate: optionsSetup.rotate,
      formatter: `{b}${numberValue}${percentage}`,
      padding: optionsSetup.padding,
      fontSize: optionsSetup.fontSize,
      color: optionsSetup.fontColor == '' ? 'inherit' : optionsSetup.fontColor,
      fontWeight: optionsSetup.fontWeight,
      fontStyle: optionsSetup.fontStyle,
      fontFamily: optionsSetup.fontFamily
    },
    labelLine: {
      show: optionsSetup.isShowLabelLine,
      length: optionsSetup.labelLineLength,
      length2: optionsSetup.labelLineLength2,
      smooth: optionsSetup.labelLineSmooth,
      lineStyle: {
        color: optionsSetup.lineStyleColor == '' ? null : optionsSetup.lineStyleColor,
        width: optionsSetup.lineStyleWidth,
        type: optionsSetup.lineStyleType
      }
    },
    data: val
  }
  options.value.series[0] = series
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

editorOptions()
registerLinkageTarget() // 联动-目标组件逻辑

onMounted(() => {
  registerChartLinkage(myVChart) // 联动-源组件逻辑（需要 myVChart 的 chart，所以放在 mounted）
})
</script>

<style scoped lang="scss">
.echarts {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
