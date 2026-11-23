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

defineOptions({ name: 'WidgetFunnel' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  color: [],
  title: {
    text: '',
    textStyle: {
      color: '#fff'
    }
  },
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b} : {c}'
  },
  legend: {
    x: 'center',
    y: '92%',
    textStyle: {
      color: '#fff'
    }
  },
  series: [
    {
      name: '',
      type: 'funnel',
      left: 'center',
      width: '80%',
      //maxSize: '80%',
      sort: 'descending',
      label: {
        normal: {
          show: true,
          position: 'inside',
          formatter: '{c}',
          textStyle: {
            color: '#fff',
            fontSize: 14
          }
        },
        emphasis: {
          position: 'inside',
          formatter: '{b}: {c}'
        }
      },
      itemStyle: {
        normal: {
          opacity: 0.8,
          borderColor: 'rgba(12, 13, 43, .9)',
          borderWidth: 1,
          shadowBlur: 4,
          shadowOffsetX: 0,
          shadowOffsetY: 0,
          shadowColor: 'rgba(0, 0, 0, .6)'
        }
      },
      data: []
    }
  ]
})

// 修改图标options属性
function editorOptions() {
  setEnding()
  setOptionsText()
  setOptionsTitle()
  setOptionsTooltip()
  setOptionsLegend()
  setOptionsColor()
  setOptionsData()
}

// 翻转
function setEnding() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  if (optionsSetup.ending) {
    series[0].sort = 'ascending'
  } else {
    series[0].sort = 'descending'
  }
}

// 数值设置
function setOptionsText() {
  const optionsSetup = props.value!.setup
  const normal = {
    show: optionsSetup.isShow,
    position: optionsSetup.fontPosition,
    distance: optionsSetup.fontDistance,
    formatter: !!optionsSetup.percentSign ? '{c}%' : '{c}',
    textStyle: {
      color: optionsSetup.fontColor,
      fontSize: optionsSetup.fontSize,
      fontWeight: optionsSetup.fontWeight,
      fontStyle: optionsSetup.fontStyle,
      fontFamily: optionsSetup.fontFamily
    }
  }
  options.value.series[0].label['normal'] = normal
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
  for (const key in options.value.series) {
    if (options.value.series[key].type == 'funnel') {
      options.value.series[key].data = staticData
    }
  }
}

function renderingFn(val) {
  for (const key in options.value.series) {
    if (options.value.series[key].type == 'funnel') {
      options.value.series[key].data = val
    }
  }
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
