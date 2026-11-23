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

defineOptions({ name: 'WidgetRadar' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  title: {},
  legend: {},
  radar: {
    indicator: []
  },
  series: []
})

function editorOptions() {
  setOptionsTitle()
  setOptionsRadar()
  setOptionsLegend()
  setOptionsTooltip()
  setOptionsMargin()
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

// 雷达设置
function setOptionsRadar() {
  const optionsSetup = props.value!.setup
  const axisLine = {
    show: optionsSetup.axisLineShow,
    lineStyle: {
      color: optionsSetup.axisLineColor,
      opacity: optionsSetup.axisLineOpacity / 100
    }
  }
  const axisName = {
    show: optionsSetup.axisNameShow,
    color: optionsSetup.axisNameColor,
    fontSize: optionsSetup.axisNameFontSize,
    fontStyle: optionsSetup.axisNamFontStyle,
    fontWeight: optionsSetup.axisNamFontWeight
  }
  const splitLine = {
    show: optionsSetup.splitLineShow,
    lineStyle: {
      color: optionsSetup.splitLineColor,
      opacity: optionsSetup.splitLineOpacity / 100
    }
  }
  options.value.radar.axisLine = axisLine
  // echarts5.X以上，name属性被替换为axisName
  options.value.radar.name = axisName
  options.value.radar.splitLine = splitLine
  options.value.radar.shape = optionsSetup.radarShape
  options.value.radar.splitNumber = optionsSetup.splitNumber
}

// 图例配置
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
      series[0].data[i].name = name[i]
    }
    options.value.legend['data'] = name
  } else {
    const arr = legendName.split('|')
    for (let i = 0; i < arr.length; i++) {
      series[0].data[i].name = arr[i]
    }
    options.value.legend['data'] = arr
  }
}

// tooltip 提示语设置，鼠标放置显示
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

// 雷达大小设置
function setOptionsMargin() {
  options.value.radar.radius = '70%'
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
  const optionsSetup = props.value!.setup
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.color = arrColor
  // 雷达设置相关
  const indicator = optionsSetup.dynamicAddRadar
  options.value.radar.indicator = indicator
  // 雷达图key值
  const radarKeys: any[] = []
  for (const i in indicator) {
    radarKeys[i] = indicator[i].key
  }
  const name: any[] = []
  const data: any[] = []
  const legendName: any[] = []
  for (const i in val) {
    name[i] = val[i].name
  }
  for (const i in name) {
    const values = new Array(radarKeys.length).fill(0)
    for (const j in radarKeys) {
      for (const k in val) {
        if (val[k].name == name[i]) {
          values[j] = val[k][radarKeys[j]]
        }
      }
    }
    data.push({
      name: name[i],
      value: values,
      label: {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor == '' ? null : optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      },
      lineStyle: {
        normal: {
          width: optionsSetup.lineWidth,
          type: optionsSetup.lineType,
          color: arrColor[i]
        }
      }
    })
    legendName.push(name[i])
  }
  options.value.series[0] = {
    type: 'radar',
    data: data,
    symbolSize: optionsSetup.symbolSize,
    areaStyle: {
      normal: {
        opacity: optionsSetup.opacity / 100
      }
    }
  }
  options.value.legend['data'] = legendName
  setOptionsLegendName(legendName)
}

function renderingFn(val) {
  const optionsSetup = props.value!.setup
  //颜色
  const customColor = optionsSetup.customColor
  const arrColor: any[] = []
  for (let i = 0; i < customColor.length; i++) {
    arrColor.push(customColor[i].color)
  }
  options.value.color = arrColor
  // 雷达设置相关
  const indicator = optionsSetup.dynamicAddRadar
  options.value.radar.indicator = indicator
  // 雷达图key值
  const radarKeys: any[] = []
  for (const i in indicator) {
    radarKeys[i] = indicator[i].key
  }
  const name: any[] = []
  const data: any[] = []
  const legendName: any[] = []
  for (const i in val.value) {
    name.push(val.value[i][val.name])
  }
  for (const i in name) {
    const values = new Array(radarKeys.length).fill(0)
    for (const j in radarKeys) {
      for (const k in val.value) {
        if (val.value[k][val.name] == name[i]) {
          values[j] = val.value[k][radarKeys[j]]
        }
      }
    }
    data.push({
      name: name[i],
      value: values,
      label: {
        show: optionsSetup.isShow,
        position: optionsSetup.fontPosition,
        distance: optionsSetup.fontDistance,
        fontSize: optionsSetup.fontSize,
        color: optionsSetup.fontColor == '' ? null : optionsSetup.fontColor,
        fontWeight: optionsSetup.fontWeight,
        fontStyle: optionsSetup.fontStyle,
        fontFamily: optionsSetup.fontFamily
      },
      lineStyle: {
        normal: {
          type: optionsSetup.lineType,
          color: arrColor[i]
        }
      }
    })
    legendName.push(name[i])
  }
  const series0 = {
    type: 'radar',
    data: data,
    symbolSize: optionsSetup.symbolSize,
    areaStyle: {
      normal: {
        opacity: optionsSetup.opacity / 100
      }
    }
  }
  options.value.series[0] = series0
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
<style lang="scss" scoped>
.echarts {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

/* 本例子css */
.txtScroll-top {
  overflow: hidden;
  position: relative;
}

.title {
  display: flex;
  flex-direction: row;
  width: 100%;
}

.title > div {
  height: 50px;
  line-height: 50px;
  width: 100%;
}

.txtScroll-top .bd {
  width: 100%;
}

.txtScroll-top .infoList li {
  height: 50px;
  line-height: 50px;
  display: flex;
  flex-direction: row;
}

.txtScroll-top .infoList li > div {
  width: 100%;
}

/*.txtScroll-top .infoList li:nth-child(n) {
  background: rgb(0, 59, 81);
}

.txtScroll-top .infoList li:nth-child(2n) {
  background: rgb(10, 39, 50);
}*/
</style>
