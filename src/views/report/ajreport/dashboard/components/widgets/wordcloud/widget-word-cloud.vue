<script lang="ts" setup>
import { Echart } from '@/components/echart'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetWordCloud' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const wordCloudReady = ref(false) // echarts-wordcloud 动态加载（注册 wordCloud 系列）完成后才创建图表
const options = ref<any>({
  tooltip: {
    show: true
  },
  series: [
    {
      type: 'wordCloud',
      size: ['9%', '99%'],
      sizeRange: [6, 30],
      textRotation: [0, 45, 90, -45],
      rotationRange: [-45, 90],
      shape: 'circle',
      textPadding: 0,
      autoSize: {
        enable: true,
        minSize: 6
      },
      textStyle: {
        fontFamily: 'sans-serif',
        color: function () {
          return (
            'rgb(' +
            [
              Math.round(Math.random() * 160),
              Math.round(Math.random() * 160),
              Math.round(Math.random() * 160)
            ].join(',') +
            ')'
          )
        }
      },
      data: []
    }
  ]
})

/** 按当前配置刷新图表 options */
function editorOptions() {
  setOptionsTitle()
  setOptionsWordCloud()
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

/** 词云设置 */
function setOptionsWordCloud() {
  const optionsSetup = props.value!.setup
  const series = {
    type: 'wordCloud',
    size: ['9%', '99%'],
    sizeRange: [optionsSetup.minRangeSize, optionsSetup.maxRangeSize],
    textRotation: [0, 45, 90, -45],
    rotationRange: [optionsSetup.minRotationRange, optionsSetup.maxRotationRange],
    shape: 'circle',
    textPadding: 0,
    autoSize: {
      enable: true,
      minSize: 6
    },
    textStyle: {
      fontWeight: optionsSetup.textFontWeight,
      color: function () {
        return (
          'rgb(' +
          [
            Math.round(Math.random() * 160),
            Math.round(Math.random() * 160),
            Math.round(Math.random() * 160)
          ].join(',') +
          ')'
        )
      }
    }
  }
  // 拼好的词云系列不赋给 options，字号范围、旋转范围、字重配置因此不生效
  return series
}

/** tooltip 设置 */
function setOptionsTooltip() {
  const optionsSetup = props.value!.setup
  const tooltip = {
    trigger: 'item',
    show: optionsSetup.isShowTooltip,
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
  for (const key in options.value.series) {
    options.value.series[key].data = staticData
  }
}

/** 渲染动态数据 */
function renderingFn(val) {
  for (const key in options.value.series) {
    options.value.series[key].data = val
  }
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

import('echarts-wordcloud').then(() => {
  wordCloudReady.value = true
})

/** 初始化 */
onMounted(() => {
  editorOptions()
  registerLinkageTarget() // 联动-目标组件逻辑
})
</script>

<template>
  <div :style="styleObj" ref="word-cloud" class="flex can-class">
    <Echart
      v-if="wordCloudReady"
      ref="myVChart"
      class="overflow-hidden"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>
