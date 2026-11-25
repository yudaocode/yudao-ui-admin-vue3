<template>
  <div :style="styleObj">
    <Echart
      v-if="mapReady"
      ref="myVChart"
      class="overflow-hidden"
      :options="options"
      height="100%"
      theme="default"
      not-merge="auto"
    />
  </div>
</template>

<script lang="ts" setup>
import { Echart } from '@/components/Echart'
import echarts from '@/plugins/echarts'
import {
  boundaryRegion,
  loadMap,
  mapName,
  regionName
} from '@/views/report/ajreport/dashboard/components/core/maps/mapLoader'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/useWidget'

defineOptions({ name: 'widgetChinaMap' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const { styleObj, registerLinkageTarget, stopRefresh, mapLinkageParams, loadDynamicData } =
  useWidget(props, { setOptionsData })
const mapReady = ref(false) // 地图注册完成后才创建图表
let mapLoadSeq = 0 // 丢弃过期的地图加载

const options = ref<any>({
  xAxis: {
    axisLine: false
  },
  yAxis: {
    axisLine: false
  },
  title: {
    show: true
  },
  visualMap: {
    min: 0,
    max: 1000000,
    text: ['高', '低'],
    color: ['#073684', '#061E3D']
  },
  tooltip: {
    trigger: 'item',
    formatter: function (params) {
      console.log(params)
      let value = params.value
      if (isNaN(value)) {
        value = 0
      }
      return params.name + ' : ' + value
    }
  },
  geo: [
    {
      map: mapName('china'),
      regions: [boundaryRegion()],
      show: true,
      roam: false,
      layoutSize: '80%',
      label: {
        emphasis: {
          show: false,
          color: 'white'
        }
      },
      itemStyle: {
        normal: {
          borderColor: new echarts.graphic.LinearGradient(
            0,
            0,
            0,
            1,
            [
              {
                offset: 0,
                color: '#00F6FF'
              },
              {
                offset: 1,
                color: '#53D9FF'
              }
            ],
            false
          ),
          borderWidth: 3,
          shadowColor: 'rgba(10,76,139,1)',
          shadowOffsetY: 0,
          shadowBlur: 60
        }
      }
    }
  ],
  series: [
    {
      aspectScale: 0.75,
      type: 'map',
      map: mapName('china'),
      effect: {
        show: false,
        period: 6,
        trailLength: 0.7,
        color: '#fff',
        symbolSize: 3
      },
      label: {
        normal: {
          //调整数值
          position: 'right',
          // 地图省市区显隐
          show: false,
          color: '#53D9FF',
          fontSize: 20
        },
        emphasis: {
          show: true
        }
      },
      itemStyle: {
        normal: {
          //地图块颜色
          areaColor: {
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {
                offset: 0,
                color: '#073684' // 0% 处的颜色
              },
              {
                offset: 1,
                color: '#061E3D' // 100% 处的颜色
              }
            ]
          },
          borderColor: '#215495',
          borderWidth: 1
        },
        //鼠标放置颜色加深
        emphasis: {
          areaColor: {
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              {
                offset: 0,
                color: '#073684' // 0% 处的颜色
              },
              {
                offset: 1,
                color: '#2B91B7' // 100% 处的颜色
              }
            ]
          }
        }
      },
      data: []
    }
  ]
})

/** 刷新图表配置 */
async function editorOptions() {
  // 先确保地图已注册；快速切换地图时用序号丢弃过期的调用
  const seq = ++mapLoadSeq
  try {
    await loadMap('china')
  } catch (e) {
    console.error(e)
    return
  }
  if (seq !== mapLoadSeq) return
  setOptionsTitle()
  setOptionsTooltip()
  setOptionsMap()
  setOptionsData()
  mapReady.value = true
}

/** 标题设置 */
function setOptionsTitle() {
  const optionsSetup = props.value!.setup
  const title: any = {}
  title.text = optionsSetup.titleText
  title.show = optionsSetup.isNoTitle
  title.left = optionsSetup.textAlign
  title.textStyle = {
    color: optionsSetup.textColor,
    fontSize: optionsSetup.textFontSize,
    fontWeight: optionsSetup.textFontWeight,
    fontStyle: optionsSetup.textFontStyle
  }
  title.subtext = optionsSetup.subText
  title.subtextStyle = {
    color: optionsSetup.subTextColor,
    fontWeight: optionsSetup.subTextFontWeight,
    fontSize: optionsSetup.subTextFontSize,
    fontStyle: optionsSetup.subTextFontStyle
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
    enterable: true,
    textStyle: {
      color: optionsSetup.tooltipColor,
      fontSize: optionsSetup.tooltipFontSize,
      fontWeight: optionsSetup.tooltipFontWeight,
      fontStyle: optionsSetup.tooltipFontStyle,
      fontFamily: optionsSetup.tooltipFontFamily
    }
  }
  options.value.tooltip = { ...options.value.tooltip, ...tooltip }
}

/** 地图设置 */
function setOptionsMap() {
  const optionsSetup = props.value!.setup
  const label = {
    normal: {
      //调整数值
      position: 'right',
      // 地图省市区显隐
      show: optionsSetup.isShowMap,
      color: optionsSetup.colorMap,
      fontSize: optionsSetup.fontSizeMap
    },
    emphasis: {
      show: false
    }
  }
  const itemStyle = {
    normal: {
      //地图块颜色
      areaColor: {
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          {
            offset: 0,
            color: optionsSetup.font0PreColor // 0% 处的颜色
          },
          {
            offset: 1,
            color: optionsSetup.font100PreColor // 100% 处的颜色
          }
        ]
      },
      borderColor: optionsSetup.borderColor,
      borderWidth: 1
    },
    //鼠标放置颜色加深
    emphasis: {
      areaColor: {
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          {
            offset: 0,
            color: '#073684' // 0% 处的颜色
          },
          {
            offset: 1,
            color: optionsSetup.fontHighlightColor // 100% 处的颜色
          }
        ]
      }
    }
  }
  options.value.visualMap.color = [optionsSetup.num100PreColor, optionsSetup.num0PreColor]
  options.value.series[0]['label'] = label
  options.value.series[0]['itemStyle'] = itemStyle
}

/** 数据解析；也是联动目标收到消息时的处理 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

function staticDataFn(val) {
  setSeriesData(val)
}

function renderingFn(val) {
  setSeriesData(val)
}

/** 写入地图数据：统一兼容的区域名称；末尾追加境界线配置（不参与 visualMap 最大值） */
function setSeriesData(val) {
  const data = val.map((item) => ({ ...item, name: regionName(item.name) }))
  options.value.series[0].data = [...data, boundaryRegion()]
  options.value.visualMap.max = Math.max(...data.map(({ value }) => value))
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
onBeforeUnmount(() => {
  mapLoadSeq++ // 作废还在进行的地图加载；定时刷新由 useWidget 在卸载时清理
})
</script>
