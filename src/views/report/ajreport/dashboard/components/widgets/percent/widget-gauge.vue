<script lang="ts" setup>
import { Echart } from '@/components/echart'
import echarts from '@/plugins/echarts'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

defineOptions({ name: 'WidgetGauge' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })

const options = ref<any>({
  series: [
    {
      type: 'gauge',
      z: 100,
      axisLine: {
        lineStyle: {
          width: 10,
          color: [
            [
              0.3,
              new echarts.graphic.LinearGradient(0, 1, 1, 0, [
                {
                  offset: 0,
                  color: 'rgba(0, 237, 3,0.1)'
                },
                {
                  offset: 0.5,
                  color: 'rgba(0, 237, 3,0.6)'
                },
                {
                  offset: 1,
                  color: 'rgba(0, 237, 3,1)'
                }
              ])
            ],
            [
              0.7,
              new echarts.graphic.LinearGradient(0, 1, 1, 0, [
                {
                  offset: 0,
                  color: 'rgba(255, 184, 0,0.1)'
                },
                {
                  offset: 0.5,
                  color: 'rgba(255, 184, 0,0.6)'
                },
                {
                  offset: 1,
                  color: 'rgba(255, 184, 0,1)'
                }
              ])
            ],
            [
              1,
              new echarts.graphic.LinearGradient(0, 1, 1, 0, [
                {
                  offset: 0,
                  color: 'rgba(175, 36, 74,0.1)'
                },
                {
                  offset: 0.5,
                  color: 'rgba(255, 36, 74,0.6)'
                },
                {
                  offset: 1,
                  color: 'rgba(255, 36, 74,1)'
                }
              ])
            ]
          ]
        }
      },
      pointer: {
        itemStyle: {
          color: 'auto'
        }
      },
      axisTick: {
        show: true,
        distance: 0,
        length: 10,
        lineStyle: {
          color: 'auto',
          width: 2
        }
      },
      splitLine: {
        show: true,
        distance: 0,
        length: 14,
        lineStyle: {
          color: 'auto',
          width: 4
        }
      },
      axisLabel: {
        show: true,
        color: 'white',
        distance: 2,
        fontSize: 10
      },
      detail: {
        valueAnimation: true,
        formatter: function (value) {
          // 这里引用了未定义的 series：setOptions 在首帧前整体换掉 detail，此 formatter 不会被调用
          // @ts-expect-error 原版遗留：series 未定义
          const max = series[0].max // 获取最大值
          const formattedValue = ((value / max) * 100).toFixed(0) // 计算格式化后的数值
          return formattedValue + ' %' // 拼接百分号
        },
        color: 'white',
        fontSize: 18
      },
      data: [
        {
          value: 70
        }
      ]
    }
  ]
})

function editorOptions() {
  setOptionsTitle()
  setOptions()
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

function setOptions() {
  const optionsSetup = props.value!.setup
  const series = options.value.series
  if (series[0].type == 'gauge') {
    // 轴线相关
    const axisLine = {
      show: optionsSetup.ringShow,
      lineStyle: {
        width: optionsSetup.pieWeight,
        color: [
          [
            0.3,
            new echarts.graphic.LinearGradient(0, 1, 1, 0, [
              {
                offset: 0,
                color: optionsSetup.color30p0
              },
              {
                offset: 0.5,
                color: optionsSetup.color30p5
              },
              {
                offset: 1,
                color: optionsSetup.color30p10
              }
            ])
          ],
          [
            0.7,
            new echarts.graphic.LinearGradient(0, 1, 1, 0, [
              {
                offset: 0,
                color: optionsSetup.color70p0
              },
              {
                offset: 0.5,
                color: optionsSetup.color70p5
              },
              {
                offset: 1,
                color: optionsSetup.color70p10
              }
            ])
          ],
          [
            1,
            new echarts.graphic.LinearGradient(0, 1, 1, 0, [
              {
                offset: 0,
                color: optionsSetup.color100p0
              },
              {
                offset: 0.5,
                color: optionsSetup.color100p5
              },
              {
                offset: 1,
                color: optionsSetup.color100p10
              }
            ])
          ]
        ]
      }
    }
    // 刻度线
    const axisTick = {
      show: optionsSetup.tickShow,
      splitNumber: optionsSetup.tickSplitNumber,
      distance: optionsSetup.tickDistance,
      length: optionsSetup.tickLength,
      lineStyle: {
        color: 'auto',
        width: optionsSetup.tickWidth,
        type: optionsSetup.tickType
      }
    }
    // 分隔线-指标线
    const splitLine = {
      show: optionsSetup.splitShow,
      distance: optionsSetup.splitDistance,
      length: optionsSetup.splitLength,
      lineStyle: {
        color: 'auto',
        width: optionsSetup.splitWidth,
        type: optionsSetup.splitType
      }
    }
    // 刻度标签
    const axisLabel = {
      show: optionsSetup.labelShow,
      color: optionsSetup.labelColor,
      distance: optionsSetup.labelDistance,
      fontSize: optionsSetup.labelFontSize,
      fontWeight: optionsSetup.labelFontWeight,
      fontStyle: optionsSetup.labelFontStyle,
      fontFamily: optionsSetup.labelFontFamily
    }
    // 最小值、最大值可为负数，最小值须小于最大值，否则按原来的 0–100；旧大屏没有最小值按 0，刻度、百分比同原来
    const minValue = Number(optionsSetup.minValue) || 0
    const maxValue = Number(optionsSetup.maxValue)
    const valid = Number.isFinite(minValue) && Number.isFinite(maxValue) && minValue < maxValue
    const min = valid ? minValue : 0
    const max = valid ? maxValue : 100
    const detail = {
      show: optionsSetup.isShow,
      formatter: function (value) {
        // 数值在最小值到最大值之间的位置
        const formattedValue = (((value - min) / (max - min)) * 100).toFixed(0)
        // 拼接百分号
        if (optionsSetup.percentage) {
          return formattedValue + ' %'
        } else {
          return formattedValue
        }
      },
      color: optionsSetup.detailColor,
      fontSize: optionsSetup.detailFontSize,
      fontWeight: optionsSetup.detailFontWeight,
      fontStyle: optionsSetup.detailFontStyle,
      fontFamily: optionsSetup.detailFontFamily
    }
    series[0].axisLine = axisLine
    series[0].axisTick = axisTick
    series[0].splitLine = splitLine
    series[0].axisLabel = axisLabel
    series[0].detail = detail
    series[0].min = min
    series[0].max = max
    series[0].startAngle = optionsSetup.startAngle
    series[0].endAngle = optionsSetup.endAngle
    series[0].clockwise = optionsSetup.clockwise
  }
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
  const series = options.value.series
  const num = val[0]['num']
  const data = [
    {
      value: num
    }
  ]
  series[0].data = data
}

function renderingFn(val) {
  const series = options.value.series
  const data = [
    {
      value: val[0].value
    }
  ]
  series[0].data = data
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

editorOptions()

/** 初始化 */
onMounted(() => {
  registerLinkageTarget()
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
  </div>
</template>
