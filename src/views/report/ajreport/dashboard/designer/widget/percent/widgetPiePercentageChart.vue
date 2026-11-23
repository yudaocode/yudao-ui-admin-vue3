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

defineOptions({ name: 'widgetPiePercentageChart' }) //百分比图参考：https://www.makeapie.com/editor.html?c=xFkzKG-bpl

const props = defineProps(widgetProps)
const {
  optionsSetup,
  styleObj,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })

let per = 60

const options = ref<any>({
  richInheritPlainLabel: false, // ECharts 6：rich 不继承外层 label 样式，保持 v5 观感
  title: {
    text: '{nums|' + per + '}{percent|%}',
    x: 'center',
    y: 'center',
    textStyle: {
      rich: {
        nums: {
          fontSize: 60,
          color: '#29EEF3'
        },
        percent: {
          fontSize: 30,
          color: '#29EEF3'
        }
      }
    }
  },
  legend: {
    type: 'plain',
    orient: 'vertical',
    right: 0,
    top: '10%',
    align: 'auto',
    data: [
      {
        name: '1',
        icon: 'circle'
      },
      {
        name: '2',
        icon: 'circle'
      },
      {
        name: '3',
        icon: 'circle'
      },
      {
        name: '4',
        icon: 'circle'
      }
    ],
    textStyle: {
      color: 'white',
      fontSize: 16,
      padding: [10, 1, 10, 0]
    },
    selectedMode: false
  },
  series: [
    {
      //name: '圆环',
      type: 'pie',
      radius: ['80%', '65%'],
      silent: true,
      clockwise: true,
      startAngle: 90,
      z: 0,
      label: {
        normal: {
          position: 'center'
        }
      },
      data: [
        {
          value: per,
          name: '',
          itemStyle: {
            normal: {
              color: {
                // 完成的圆环的颜色
                colorStops: [
                  {
                    offset: 0,
                    color: '#4FADFD' // 0% 处的颜色
                  },
                  {
                    offset: 1,
                    color: '#28E8FA' // 100% 处的颜色
                  }
                ]
              }
            }
          }
        },
        {
          value: 100 - per,
          name: '',
          label: {
            normal: {
              show: false
            }
          },
          //剩余圆环颜色
          itemStyle: {
            normal: {
              color: '#173164'
            }
          }
        }
      ]
    },
    {
      name: 'percent',
      type: 'gauge',
      radius: '80%',
      center: ['50%', '50%'],
      startAngle: 0,
      endAngle: 360,
      hoverAnimation: true,
      splitNumber: 12,
      axisTick: {
        show: false
      },
      splitLine: {
        length: 15,
        distance: -10,
        lineStyle: {
          width: 2,
          color: '#061740'
        }
      },
      axisLabel: {
        show: false
      },
      pointer: {
        show: false
      },
      axisLine: {
        lineStyle: {
          opacity: 0
        }
      },
      detail: {
        show: false
      },
      data: [
        {
          value: 0,
          name: ''
        }
      ]
    }
  ]
})

function editorOptions() {
  setOptionsTitle()
  setOptionsColor()
  setOptionsData()
  setOptionLine()
  setOptionRadius()
  setOptionSurplusColor()
}

function setOptionsTitle() {
  const optionsSetup = props.value!.setup
  const title = options.value.title
  title.x = 'center'
  title.y = 'center'
  const rich = {
    nums: {
      color: optionsSetup.textNumColor,
      fontSize: optionsSetup.textNumFontSize,
      fontWeight: optionsSetup.textNumFontWeight,
      fontStyle: optionsSetup.textNumFontStyle,
      fontFamily: optionsSetup.textNumFontFamily
    },
    percent: {
      color: optionsSetup.textPerColor,
      fontSize: optionsSetup.textPerFontSize,
      fontWeight: optionsSetup.textPerFontWeight,
      fontStyle: optionsSetup.textPerFontStyle,
      fontFamily: optionsSetup.textPerFontFamily
    }
  }
  title.textStyle['rich'] = rich
  options.value.title = title
}

//圆环0-100%颜色
function setOptionsColor() {
  const optionsSetup = props.value!.setup
  const itemStyle = options.value.series[0]['data'][0]['itemStyle']
  const normal = {
    color: {
      // 完成的圆环的颜色
      colorStops: [
        {
          offset: 0,
          color: optionsSetup.color0Start // 0% 处的颜色
        },
        {
          offset: 1,
          color: optionsSetup.color100End // 100% 处的颜色
        }
      ]
    }
  }
  itemStyle['normal'] = normal
}

function setOptionSurplusColor() {
  const itemStyle = options.value.series[0]['data'][1]['itemStyle']
  const normal = {
    color: optionsSetup.value.colorsurplus
  }
  itemStyle['normal'] = normal
}

function setOptionLine() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[1]
  const splitLine = {
    length: optionsSetup.lineLength,
    distance: optionsSetup.lineDistance,
    lineStyle: {
      width: optionsSetup.lineWidth,
      color: optionsSetup.lineColor
    }
  }
  series.splitNumber = optionsSetup.lineNumber
  series.splitLine = splitLine
}

function setOptionRadius() {
  const optionsSetup = props.value!.setup
  options.value.series[0].radius = [optionsSetup.innerNumber + '%', optionsSetup.outerNumber + '%']
  options.value.series[1].radius = optionsSetup.outerNumber + '%'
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
  const title = options.value.title
  const num = val[0]['num']
  title.text = '{nums|' + num + '}{percent|%}'
  options.value.series[0]['data'][0]['value'] = num
  options.value.series[0]['data'][1]['value'] = 100 - num
}

// 动态数据回来后（原 getEchartData 里 then 的处理，原样）
function renderingFn(res) {
  // 数据集无行（或字段映射尚未完成）时不处理，避免 res[0] 为 undefined 抛 TypeError（同 widgetText.vue）
  if (!res || res.length === 0) return
  options.value.title.text = '{nums|' + res[0].value + '}{percent|%}'
  options.value.series[0]['data'][0]['value'] = res[0].value
  options.value.series[0]['data'][1]['value'] = 100 - res[0].value
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

editorOptions()

onMounted(() => {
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
