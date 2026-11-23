<template>
  <div :style="styleObj">
    <Echart
      v-if="mapReady"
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
// TODO @AI：优化代码；DONE：V5 改成 <script setup>，取数、定时刷新和联动目标走共用的 support/useWidget.ts；地图仍经 support/mapLoader.js 按需注册（注册名不变），加载序号丢弃过期的调用、卸载时作废；geo 与系列配置的拼装逐段照搬，配置对象何时整体替换、何时原地修改（决定宿主 Echart 合并还是重建）与改前一致
// TODO @AI：uncoss
import { Echart } from '@/components/Echart'
import echarts from '@/plugins/echarts'
import { loadMap, mapName } from '@/views/report/ajreport/dashboard/designer/support/mapLoader'

import { conversionProvince } from '@/views/report/ajreport/dashboard/designer/support/maps/geoCoord'
import { useWidget } from '@/views/report/ajreport/dashboard/designer/support/useWidget'

// 坐标表：staticDataFn、renderingFn 会把数据里的经纬度写进去；与原版一样直接改 geoCoord.js 导出的 conversionProvince
// 这一个对象（同页的气泡图也读它），这里不做拷贝，保持原有效果
let geoCoordMap = conversionProvince

defineOptions({ name: 'widgetBarMap' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const {
  optionsSetup,
  styleObj,
  registerLinkageTarget,
  stopRefresh,
  mapLinkageParams,
  loadDynamicData
} = useWidget(props, { setOptionsData })
const mapReady = ref(false) // 地图注册完成后才创建图表
let mapLoadSeq = 0 // 丢弃过期的地图加载

const options = ref<any>({
  richInheritPlainLabel: false, // ECharts 6：rich 不继承外层 label 样式，保持 v5 观感
  title: {
    show: true
  },
  //backgroundColor: '#131C38',
  tooltip: {
    trigger: 'item',
    show: true,
    enterable: true,
    textStyle: {
      fontSize: 20,
      color: '#fff'
    },
    backgroundColor: 'rgba(0,2,89,0.8)',
    formatter: function (params, _ticket, _callback) {
      if (params.seriesType == 'scatter') {
        return params.data.name + '' + params.data.value[2]
      } else {
        return params.name
      }
    }
  },
  geo: {
    map: mapName('china'),
    show: true,
    roam: true,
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
        borderWidth: 1,
        shadowColor: 'rgba(10,76,139,1)',
        shadowOffsetY: 0,
        shadowBlur: 60
      }
    }
  },
  series: [
    // 柱状体的主干
    {
      type: 'lines',
      zlevel: 1,
      effect: {
        show: false,
        symbolSize: 5 // 图标大小
      },
      lineStyle: {
        width: 20, // 尾迹线条宽度
        color: 'rgb(22,255,255, .6)',
        opacity: 1, // 尾迹线条透明度
        curveness: 0 // 尾迹线条曲直度
      },
      silent: true,
      data: []
    },
    // 柱状体的顶部
    {
      type: 'scatter',
      coordinateSystem: 'geo',
      //geoIndex: 0,
      zlevel: 1,
      rippleEffect: {
        brushType: 'stroke'
      },
      label: {
        show: true,
        formatter: function (params) {
          return '{cnNum|' + params.data[2] + '}'
        },
        rich: {
          cnNum: {
            // 数值字号
            fontSize: 13,
            color: '#D4EEFF'
          }
        },
        position: 'top'
      },
      symbol: 'circle',
      symbolSize: [20, 10],
      itemStyle: {
        color: 'rgb(22,255,255, 1)',
        opacity: 1
      },
      silent: true,
      data: []
    },
    // 柱状体的底部
    {
      type: 'scatter',
      coordinateSystem: 'geo',
      rippleEffect: {
        brushType: 'stroke'
      },
      //geoIndex: 0,
      zlevel: 1,
      label: {
        // 这儿是处理的
        formatter: '{b}',
        position: 'bottom',
        color: '#fff',
        fontSize: 12,
        distance: 10,
        show: true
      },
      symbol: 'circle',
      symbolSize: [20, 10],
      itemStyle: {
        // color: '#F7AF21',
        color: 'rgb(22,255,255, 1)',
        opacity: 1
      },
      silent: true,
      data: []
    },
    // 底部外框
    {
      type: 'scatter',
      coordinateSystem: 'geo',
      //geoIndex: 0,
      rippleEffect: {
        brushType: 'stroke'
      },
      zlevel: 1,
      label: {
        show: false
      },
      symbol: 'circle',
      symbolSize: [40, 20],
      itemStyle: {
        color: {
          type: 'radial',
          x: 0.5,
          y: 0.5,
          r: 0.5,
          colorStops: [
            {
              offset: 0,
              color: 'rgb(22,255,255, 0)' // 0% 处的颜色
            },
            {
              offset: 0.75,
              color: 'rgb(22,255,255, 0)' // 100% 处的颜色
            },
            {
              offset: 0.751,
              color: 'rgb(22,255,255, 1)' // 100% 处的颜色
            },
            {
              offset: 1,
              color: 'rgb(22,255,255, 1)' // 100% 处的颜色
            }
          ],
          global: false // 缺省为 false
        },
        opacity: 1
      },
      silent: true,
      data: []
    }
  ]
})

// 修改图标options属性
async function editorOptions() {
  // 先确保地图已注册；快速切换地图时用序号丢弃过期的调用
  const seq = ++mapLoadSeq
  try {
    await loadMap(optionsSetup.value.mapName || 'china')
  } catch (e) {
    console.error(e)
    return
  }
  if (seq !== mapLoadSeq) return
  setOptionsTitle()
  setOptionsGeo()
  setOptionsData()
  mapReady.value = true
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

function setOptionsGeo() {
  const optionsSetup = props.value!.setup
  const geo = {
    map: mapName(optionsSetup.mapName || 'china'),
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

// 计算柱图的高度比例
function calMaxHeight(val, heightRate) {
  const maxValue = Math.max.apply(
    null,
    val.map((item) => item.value)
  )
  return heightRate / maxValue
}

// 计算柱体的主干
function calScatterTrunk(val, heightRate) {
  return val.map((item) => {
    return {
      coords: [
        geoCoordMap[item.name],
        [
          geoCoordMap[item.name][0],
          geoCoordMap[item.name][1] + item.value * calMaxHeight(val, heightRate)
        ]
      ]
    }
  })
}

// 计算柱体顶部
function calScatterTop(val, heightRate) {
  return val.map((item) => {
    return [
      geoCoordMap[item.name][0],
      geoCoordMap[item.name][1] + item.value * calMaxHeight(val, heightRate),
      item.value
    ]
  })
}

// 计算柱体的底部
function calScatterBottom(val) {
  return val.map((item) => {
    return {
      name: item.name,
      value: geoCoordMap[item.name]
    }
  })
}

// 柱体主干
function getOptionsBarTrunk(optionsSetup, arrColor, allData, heightRate) {
  const barTrunk = {
    type: 'lines',
    zlevel: 1,
    effect: {
      show: false,
      symbolSize: 5 // 图标大小
    },
    lineStyle: {
      width: optionsSetup.barWidth, // 尾迹线条宽度
      color: (params) => {
        return arrColor[params.dataIndex]
      },
      opacity: 1, // 尾迹线条透明度
      curveness: 0 // 尾迹线条曲直度
    },
    silent: true,
    data: calScatterTrunk(allData, heightRate)
  }
  return barTrunk
}

// 柱体顶
function getOptionsBarTop(optionsSetup, arrColor, allData, heightRate) {
  const barTop = {
    type: 'scatter',
    coordinateSystem: 'geo',
    //geoIndex: 0,
    zlevel: 1,
    rippleEffect: {
      brushType: 'stroke'
    },
    label: {
      show: optionsSetup.isShowFontData,
      formatter: function (params) {
        return '{cnNum|' + params.data[2] + '}'
      },
      rich: {
        cnNum: {
          // 数值字号
          fontSize: optionsSetup.fontDataSize,
          color: (params) => {
            return arrColor[params.dataIndex]
          },
          fontWeight: optionsSetup.fontDataWeight,
          fontStyle: optionsSetup.fontDataStyle,
          fontFamily: optionsSetup.fontDataFamily
        }
      },
      position: 'top'
    },
    symbol: 'circle',
    symbolSize: [optionsSetup.barWidth, 10],
    itemStyle: {
      color: (params) => {
        return arrColor[params.dataIndex]
      },
      opacity: 1
    },
    silent: true,
    data: calScatterTop(allData, heightRate)
  }
  return barTop
}

// 柱底
function getOptionsBarBottom(optionsSetup, arrColor, allData) {
  const batBottom = {
    type: 'scatter',
    coordinateSystem: 'geo',
    rippleEffect: {
      brushType: 'stroke'
    },
    //geoIndex: 0,
    zlevel: 1,
    label: {
      // 这儿是处理的
      show: optionsSetup.isShowFontText,
      formatter: '{b}',
      position: 'bottom',
      fontSize: optionsSetup.fontTextSize,
      color: (params) => {
        return arrColor[params.dataIndex]
      },
      fontWeight: optionsSetup.fontTextWeight,
      fontStyle: optionsSetup.fontTextStyle,
      fontFamily: optionsSetup.fontTextFamily,
      distance: 10
    },
    symbol: 'circle',
    symbolSize: [optionsSetup.barWidth, 10],
    itemStyle: {
      color: (params) => {
        return arrColor[params.dataIndex]
      },
      opacity: 1
    },
    silent: true,
    data: calScatterBottom(allData)
  }
  return batBottom
}

// 柱底外圆
function getOptionsBarBottomOut(optionsSetup, arrColor, allData) {
  const barBottomOut = {
    type: 'scatter',
    coordinateSystem: 'geo',
    //geoIndex: 0,
    rippleEffect: {
      brushType: 'stroke'
    },
    zlevel: 1,
    label: {
      show: false
    },
    symbol: 'circle',
    symbolSize: [optionsSetup.barBottomOutSymbolSize, 10],
    // 渐变色
    itemStyle: {
      color: (params) => {
        return {
          type: 'radial',
          x: 0.5,
          y: 0.5,
          r: 0.5,
          colorStops: [
            {
              offset: 0,
              color: 'rgba(22,255,255, 0)' // 0% 处的颜色
            },
            {
              offset: 0.75,
              color: 'rgba(22,255,255, 0)' // 100% 处的颜色
            },
            {
              offset: 0.751,
              color: arrColor[params.dataIndex] // 100% 处的颜色
            },
            {
              offset: 1,
              color: arrColor[params.dataIndex] // 100% 处的颜色
            }
          ],
          global: false // 缺省为 false
        }
      },
      opacity: 1
    },
    silent: true,
    data: calScatterBottom(allData)
  }
  return barBottomOut
}

//数据解析
function setOptionsData(e?, paramsConfig?) {
  stopRefresh() // 不管咋，先干掉上一次的定时任务，避免多跑
  mapLinkageParams(e, paramsConfig) // 联动接收者：按参数映射改写取数参数（兼容 dynamicData undefined）
  const optionsData = props.value!.data // 数据类型 静态 or 动态
  optionsData.dataType === 'staticData'
    ? staticDataFn(optionsData.staticData)
    : loadDynamicData(optionsData.dynamicData, optionsData.refreshTime, renderingFn)
}

function staticDataFn(val) {
  let name: any[] = []
  let latitude: any[] = []
  let longitude: any[] = []
  let value: any[] = []
  for (const i in val) {
    name[i] = val[i].name
    latitude[i] = val[i].latitude
    longitude[i] = val[i].longitude
    value[i] = val[i].value
  }
  let allData: any[] = []
  for (const i in name) {
    geoCoordMap[name[i]] = [latitude[i], longitude[i]]
    const obj = {
      name: name[i],
      value: value[i]
    }
    allData.push(obj)
  }
  const optionsSetup = props.value!.setup
  const heightRate = optionsSetup.heightRate
  // 颜色设置
  const customColor = optionsSetup.customColor
  if (!customColor) return
  const arrColor: any[] = []
  for (const i in val) {
    arrColor.push(customColor[(i as any) % customColor.length].color)
  }
  options.value.series[1] = getOptionsBarTrunk(optionsSetup, arrColor, allData, heightRate)
  options.value.series[2] = getOptionsBarTop(optionsSetup, arrColor, allData, heightRate)
  options.value.series[3] = getOptionsBarBottom(optionsSetup, arrColor, allData)
  options.value.series[4] = getOptionsBarBottomOut(optionsSetup, arrColor, allData)
}

function renderingFn(val) {
  let name: any[] = []
  let latitude: any[] = []
  let longitude: any[] = []
  let value: any[] = []
  for (const i in val) {
    name[i] = val[i].name
    latitude[i] = val[i].latitude
    longitude[i] = val[i].longitude
    value[i] = val[i].value
  }
  for (const i in val) {
    name[i] = val[i].name
    latitude[i] = val[i].latitude
    longitude[i] = val[i].longitude
    value[i] = val[i].value
  }
  let allData: any[] = []
  for (const i in name) {
    geoCoordMap[name[i]] = [latitude[i], longitude[i]]
    const obj = {
      name: name[i],
      value: value[i]
    }
    allData.push(obj)
  }
  const optionsSetup = props.value!.setup
  const heightRate = optionsSetup.heightRate
  // 颜色设置
  const customColor = optionsSetup.customColor
  if (!customColor) return
  const arrColor: any[] = []
  for (const i in val) {
    arrColor.push(customColor[(i as any) % customColor.length].color)
  }
  options.value.series[1] = getOptionsBarTrunk(optionsSetup, arrColor, allData, heightRate)
  options.value.series[2] = getOptionsBarTop(optionsSetup, arrColor, allData, heightRate)
  options.value.series[3] = getOptionsBarBottom(optionsSetup, arrColor, allData)
  options.value.series[4] = getOptionsBarBottomOut(optionsSetup, arrColor, allData)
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
<style lang="scss" scoped>
.echartMap {
  width: 100%;
  height: 100%;
}

.echarts {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>
