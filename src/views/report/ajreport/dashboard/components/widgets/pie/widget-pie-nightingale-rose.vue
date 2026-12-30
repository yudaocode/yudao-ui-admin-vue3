<script lang="ts" setup>
import { Echart } from '@/components/echart'
import {
  useWidget,
  widgetProps
} from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import ClickActionDialog from '@/views/report/ajreport/dashboard/components/core/linkage/click-action-dialog.vue'

defineOptions({ name: 'WidgetPieNightingaleRoseArea' }) //南丁格尔玫瑰图面积模式 参考：https://echarts.apache.org/examples/zh/editor.html?c=pie-roseType-simple

// widgetIndex：当前组件在工作区 widgets 中的索引，作为联动源时 linkage-logic 用它取联动配置
const props = defineProps(widgetProps)
const {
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
  legend: {
    top: 'bottom'
  },
  toolbox: {
    show: true,
    feature: {
      mark: { show: true }
    }
  },
  series: [
    {
      type: 'pie',
      radius: ['10%', '50%'],
      center: ['50%', '50%'],
      roseType: 'area',
      itemStyle: {
        borderRadius: 8
      },
      data: []
    }
  ]
})

/** 按当前配置刷新图表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsTooltip()
  setOptionsLegend()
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

/** tooltip 设置 */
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

/** 图例颜色修改 */
function setOptionsColor() {
  const optionsSetup = props.value!.setup
  const customColor = optionsSetup.customColor
  if (!customColor) {
    return
  }
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.color = arrColor
  options.value = Object.assign({}, options.value)
}

/** 数据解析 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType == 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

/** 渲染静态数据 */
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
    // 饼图模式：面积模式 "area"，半径模式 "radius"
    roseType: optionsSetup.nightingaleRoseType,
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
          optionsSetup.emphasisLabelFontColor == '' ? null : optionsSetup.emphasisLabelFontColor,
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
    // 引导线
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

/** 渲染动态数据 */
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
    // 饼图模式：面积模式 "area"，半径模式 "radius"
    roseType: optionsSetup.nightingaleRoseType,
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
          optionsSetup.emphasisLabelFontColor == '' ? null : optionsSetup.emphasisLabelFontColor,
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
    // 引导线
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
