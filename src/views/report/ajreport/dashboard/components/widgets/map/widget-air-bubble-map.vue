<script lang="ts" setup>
//https://www.makeapie.com/editor.html?c=x2yaz6dfRw
//https://www.makeapie.com/editor.html?c=xMpGBbTEKU
import type { GeoCoordMap } from '@/views/report/ajreport/dashboard/components/core/maps/geo-coord'

import { Echart } from '@/components/echart'
import echarts from '@/plugins/echarts'
import { useEmitt } from '@/hooks/web/useEmitt'
import {
  boundaryRegion,
  loadMap,
  mapName
} from '@/views/report/ajreport/dashboard/components/core/maps/map-loader'
import {
  conversionCity,
  conversionProvince
} from '@/views/report/ajreport/dashboard/components/core/maps/geo-coord'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
let geoCoordMap: GeoCoordMap = conversionProvince
/**
 * 按所选地图取坐标表：全国图、世界图只用省级坐标（同改动前）；省级地图再合并地级市坐标（同名时取市级），数据可按城市名定位
 */
function getGeoCoordMap(name: string): GeoCoordMap {
  return name === 'china' || name === 'world'
    ? conversionProvince
    : { ...conversionProvince, ...conversionCity }
}

let data = [
  {
    name: '南海诸岛',
    value: 1
  },
  {
    name: '北京',
    value: 524
  },
  {
    name: '天津',
    value: 14
  },
  {
    name: '上海',
    value: 150
  },
  {
    name: '重庆',
    value: 75
  },
  {
    name: '河北',
    value: 13
  },
  {
    name: '河南',
    value: 83
  },
  {
    name: '云南',
    value: 11
  },
  {
    name: '辽宁',
    value: 19
  },
  {
    name: '黑龙江',
    value: 15
  },
  {
    name: '湖南',
    value: 69
  },
  {
    name: '安徽',
    value: 260
  },
  {
    name: '山东',
    value: 39
  },
  {
    name: '新疆',
    value: 4
  },
  {
    name: '江苏',
    value: 31
  },
  {
    name: '浙江',
    value: 104
  },
  {
    name: '江西',
    value: 36
  },
  {
    name: '湖北',
    value: 1052
  },
  {
    name: '广西',
    value: 33
  },
  {
    name: '甘肃',
    value: 347
  },
  {
    name: '山西',
    value: 8
  },
  {
    name: '内蒙古',
    value: 157
  },
  {
    name: '陕西',
    value: 22
  },
  {
    name: '吉林',
    value: 4
  },
  {
    name: '福建',
    value: 36
  },
  {
    name: '贵州',
    value: 39
  },
  {
    name: '广东',
    value: 996
  },
  {
    name: '青海',
    value: 27
  },
  {
    name: '西藏',
    value: 31
  },
  {
    name: '四川',
    value: 46
  },
  {
    name: '宁夏',
    value: 16
  },
  {
    name: '海南',
    value: 22
  },
  {
    name: '台湾省',
    value: 6
  },
  {
    name: '香港',
    value: 2
  },
  {
    name: '澳门',
    value: 9
  }
]

/** 按地名取坐标，转成气泡数据 */
function convertData(data) {
  let res: any[] = []
  for (let i = 0; i < data.length; i++) {
    const name = data[i].name
    let geoCoord = geoCoordMap[name]
    if (geoCoord) {
      res.push({
        name,
        value: geoCoord.concat(data[i].value)
      })
    }
  }
  return res
}

let max = 6000,
  min = 10
// 气泡大小上下限：setOptionAirSize 会改写，必须每个实例各自持有，避免同页气泡图互相影响
let maxSize4Pin = 100,
  minSize4Pin = 20
/** 联动参数监听：需在 mounted 里同步调用，监听随组件卸载移除 */
function eventBusParams(optionsSetup, optionsData, callback) {
  useEmitt({
    name: 'eventParams',
    callback: (formParams) => {
      const uuid = optionsSetup.uuid
      if (formParams.assChart.includes(uuid)) {
        const contextData = optionsData.dynamicData.contextData
        for (const key in contextData) {
          if (formParams.hasOwnProperty(key)) {
            contextData[key] = formParams[key]
          }
        }
        callback(optionsData.dynamicData, optionsSetup)
      }
    }
  })
}

defineOptions({ name: 'WidgetAirBubbleMap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const {
  optionsSetup,
  styleObj,
  registerLinkageTarget,
  queryEchartsData,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })
const mapReady = ref(false) // 地图注册完成后才创建图表
let mapLoadSeq = 0 // 丢弃过期的地图加载

const options = ref<any>({
  //backgroundColor: '#0F1C3C',
  tooltip: {
    trigger: 'item',
    formatter: function (params) {
      if (params.value.length > 1) {
        return params.data.name + '' + params.data.value[2]
      } else {
        return params.name
      }
    }
  },
  geo: {
    map: mapName('china'),
    regions: [boundaryRegion()],
    show: true,
    roam: true,
    label: {
      emphasis: {
        show: false
      }
    },
    layoutSize: '80%',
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
        borderWidth: 1,
        shadowColor: 'rgba(10,76,139,1)',
        shadowOffsetY: 0,
        shadowBlur: 60
      }
    }
  },
  series: [
    {
      type: 'effectScatter',
      coordinateSystem: 'geo',
      rippleEffect: {
        brushType: 'stroke'
      },
      showEffectOn: 'render',
      itemStyle: {
        normal: {
          //气泡颜色
          color: {
            type: 'radial',
            x: 0.5,
            y: 0.5,
            r: 0.5,
            colorStops: [
              {
                offset: 0,
                color: 'rgba(5,80,151,0.2)'
              },
              {
                offset: 0.8,
                color: 'rgba(5,80,151,0.8)'
              },
              {
                offset: 1,
                color: 'rgba(0,108,255,0.7)'
              }
            ],
            global: false
          }
        }
      },
      label: {
        normal: {
          show: true,
          color: '#fff',
          fontWeight: 'bold',
          position: 'inside',
          formatter: function (para) {
            return '{cnNum|' + para.data.value[2] + '}'
          },
          rich: {
            cnNum: {
              fontSize: 13,
              color: '#D4EEFF'
            }
          }
        }
      },
      symbol: 'circle',
      symbolSize: function (val) {
        if (val[2] == 0) {
          return 0
        }
        return (
          ((maxSize4Pin - minSize4Pin) / (max - min)) * val[2] +
          (maxSize4Pin - ((maxSize4Pin - minSize4Pin) / (max - min)) * max) * 1.2
        )
      },
      data: convertData(data),
      zlevel: 1
    }
  ]
})

/** 刷新图表配置 */
async function editorOptions() {
  // 先确保地图已注册；快速切换地图时用序号丢弃过期的调用
  const seq = ++mapLoadSeq
  try {
    await loadMap(optionsSetup.value.mapName || 'china')
  } catch (e) {
    console.error(e)
    return
  }
  if (seq !== mapLoadSeq) {
    return
  }
  geoCoordMap = getGeoCoordMap(optionsSetup.value.mapName || 'china')
  setOptionsTitle()
  setOptionsGeo()
  setOptionsData()
  setOptionAirSize()
  setOptionsTooltip()
  mapReady.value = true
}

/** 标题设置 */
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

/** 设置地图 */
function setOptionsGeo() {
  const optionsSetup = props.value!.setup
  const geo = {
    map: mapName(optionsSetup.mapName || 'china'),
    regions: [boundaryRegion()],
    show: true,
    roam: true,
    layoutSize: '80%',
    label: {
      //调整数值
      // 地图省市区显隐
      show: optionsSetup.isShowMap,
      color: optionsSetup.fontColor,
      fontSize: optionsSetup.fontSize,
      fontWeight: optionsSetup.fontWeight,
      fontStyle: optionsSetup.fontStyle,
      fontFamily: optionsSetup.fontFamily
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
              color: optionsSetup.fontColor0 // 0% 处的颜色
            },
            {
              offset: 1,
              color: optionsSetup.fontColor100 // 100% 处的颜色
            }
          ]
        },
        borderType: optionsSetup.borderType,
        borderColor: optionsSetup.borderColor,
        borderWidth: optionsSetup.borderWidth,
        shadowColor: optionsSetup.shadowColor,
        shadowBlur: optionsSetup.shadowBlur,
        opacity: optionsSetup.opacity / 100
      }
    },
    //鼠标放置颜色加深
    emphasis: {
      label: {
        show: optionsSetup.isShowEmphasisLabel,
        color: optionsSetup.emphasisLabelFontColor,
        fontSize: optionsSetup.emphasisLabelFontSize,
        fontWeight: optionsSetup.emphasisLabelFontWeight,
        fontStyle: optionsSetup.emphasisLabelFontStyle,
        fontFamily: optionsSetup.emphasisLabelFontFamily
      },
      itemStyle: {
        areaColor: {
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            {
              offset: 0,
              color: optionsSetup.emphasisLabelFontColor0 // 0% 处的颜色
            },
            {
              offset: 1,
              color: optionsSetup.emphasisLabelFontColor100 // 100% 处的颜色
            }
          ]
        }
      }
    }
  }
  options.value.geo = geo
}

/** 设置气泡的最大、最小尺寸 */
function setOptionAirSize() {
  maxSize4Pin = optionsSetup.value.fontmaxSize4Pin
  minSize4Pin = optionsSetup.value.fontminSize4Pin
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
    },
    formatter: function (params) {
      if (params.value.length > 1) {
        return params.data.name + ' ' + params.data.value[2]
      } else {
        return params.name
      }
    }
  }
  options.value.tooltip = tooltip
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

/** 渲染静态数据 */
function staticDataFn(val) {
  const optionsSetup = props.value!.setup
  const label = options.value.series[0]['label']
  const normal = {
    show: optionsSetup.isShowData,
    color: '#fff',
    fontWeight: 'bold',
    position: 'inside',
    formatter: function (para) {
      return '{cnNum|' + para.data.value[2] + '}'
    },
    rich: {
      cnNum: {
        fontSize: optionsSetup.fontDataSize,
        color: optionsSetup.fontDataColor,
        fontWeight: optionsSetup.fontDataWeight,
        fontStyle: optionsSetup.fontDataStyle,
        fontFamily: optionsSetup.fontDataFamily
      }
    }
  }
  const data = convertData(val)
  options.value.series[0]['data'] = data
  label['normal'] = normal
}

/** 查询动态数据并渲染 */
function getEchartData(val) {
  const data = queryEchartsData(val)
  data.then((res) => {
    renderingFn(res)
  })
}

/** 渲染动态数据 */
function renderingFn(val) {
  const optionsSetup = props.value!.setup
  const label = options.value.series[0]['label']
  const normal = {
    show: optionsSetup.isShowData,
    color: '#fff',
    fontWeight: 'bold',
    position: 'inside',
    formatter: function (para) {
      return '{cnNum|' + para.data.value[2] + '}'
    },
    rich: {
      cnNum: {
        fontSize: optionsSetup.fontDataSize,
        color: optionsSetup.fontDataColor,
        fontWeight: optionsSetup.fontDataWeight,
        fontStyle: optionsSetup.fontDataStyle,
        fontFamily: optionsSetup.fontDataFamily
      }
    }
  }
  const data = convertData(val)
  options.value.series[0]['data'] = data
  label['normal'] = normal
}

watch(
  () => props.value,
  () => editorOptions(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  editorOptions()
  // 表单查询（eventParams）改写取数参数后直接取一次
  eventBusParams(props.value!.setup, props.value!.data, (dynamicData) => {
    getEchartData(dynamicData)
  })
  registerLinkageTarget() // 联动-目标组件逻辑
})

/** 卸载 */
onBeforeUnmount(() => {
  mapLoadSeq++ // 作废还在进行的地图加载；定时刷新由 useWidget 在卸载时清理
})
</script>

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
