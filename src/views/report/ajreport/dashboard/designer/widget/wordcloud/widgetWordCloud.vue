<template>
  <div :style="styleObj" ref="word-cloud" class="flex can-class">
    <Echart
      v-if="wordCloudReady"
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

defineOptions({ name: 'widgetWordCloud' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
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

// 修改图标options属性
function editorOptions() {
  setOptionsTitle()
  setOptionsWordCloud()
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

// 词云设置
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
  // 原版拼好词云系列后没有赋给 options（字号范围、旋转范围、字重配置都不生效），这里照旧不赋值
  return series
}

// tooltip 设置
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

// 数据解析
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
    options.value.series[key].data = staticData
  }
}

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
