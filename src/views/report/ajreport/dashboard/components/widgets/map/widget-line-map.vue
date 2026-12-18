<script lang="ts" setup>
import { Echart } from '@/components/echart'
import echarts from '@/plugins/echarts'
import {
  boundaryRegion,
  loadMap,
  mapName
} from '@/views/report/ajreport/dashboard/components/core/maps/map-loader'
import { conversionCity } from '@/views/report/ajreport/dashboard/components/core/maps/geo-coord'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
let geoCoordMap = conversionCity
let planePath =
  'path://M1705.06,1318.313v-89.254l-319.9-221.799l0.073-208.063c0.521-84.662-26.629-121.796-63.961-121.491c-37.332-0.305-64.482,36.829-63.961,121.491l0.073,208.063l-319.9,221.799v89.254l330.343-157.288l12.238,241.308l-134.449,92.931l0.531,42.034l175.125-42.917l175.125,42.917l0.531-42.034l-134.449-92.931l12.238-241.308L1705.06,1318.313z'

defineOptions({ name: 'WidgetLineMap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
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
  title: {
    left: 'center',
    textStyle: {
      color: '#fff'
    }
  },
  tooltip: {
    trigger: 'item',
    formatter: function (params, _ticket, _callback) {
      if (params.seriesType == 'effectScatter') {
        return '线路：' + params.data.name + '' + params.data.value[2]
      } else if (params.seriesType == 'lines') {
        return params.data.fromName + '>' + params.data.toName + '<br />' + params.data.value
      } else {
        return params.name
      }
    }
  },
  legend: {
    show: true,
    orient: 'vertical',
    top: 'bottom',
    left: 'right',
    textStyle: {
      color: '#fff'
    },
    selectedMode: 'multiple'
  },
  geo: {
    map: mapName('china'),
    regions: [boundaryRegion()],
    label: {
      emphasis: {
        show: true,
        color: 'white'
      }
    },
    roam: true,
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
      type: 'lines',
      zlevel: 1,
      effect: {
        show: false,
        period: 6,
        trailLength: 0.7,
        color: '#fff',
        symbolSize: 3
      },
      lineStyle: {
        normal: {
          color: '#a6c84c',
          width: 0,
          curveness: 0.2
        }
      },
      data: []
    },
    {
      type: 'lines',
      zlevel: 2,
      symbol: ['none', 'arrow'],
      symbolSize: 10,
      effect: {
        show: true,
        period: 4,
        trailLength: 0,
        symbol: 'arrow',
        symbolSize: 5
      },
      lineStyle: {
        normal: {
          // 颜色+ 线条
          color: '#ffa022',
          width: 1,
          opacity: 0.4,
          curveness: 0.2
        }
      },
      data: []
    },
    {
      // 起点
      type: 'effectScatter',
      coordinateSystem: 'geo',
      zlevel: 2,
      rippleEffect: {
        brushType: 'stroke'
      },
      label: {
        normal: {
          show: true,
          position: 'right',
          formatter: '{b}',
          fontSize: 22
        }
      },
      // 点的大小
      symbolSize: 10,
      itemStyle: {
        normal: {
          // 地图点颜色
          color: '#46bee9'
        }
      },
      data: []
    },
    {
      // 终点
      type: 'effectScatter',
      coordinateSystem: 'geo',
      zlevel: 2,
      rippleEffect: {
        brushType: 'stroke'
      },
      label: {
        normal: {
          show: true,
          position: 'right',
          formatter: '{b}',
          fontSize: 22
        }
      },
      // 点的大小
      symbolSize: 10,
      itemStyle: {
        normal: {
          // 地图点颜色
          color: '#46bee9'
        }
      },
      data: []
    }
  ]
})

/** 一个经度或纬度：只认数字和数字字符串，空值、非数字、超出 ±limit 都算没有 */
function toDegree(value: unknown, limit: number) {
  if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) {
    return undefined
  }
  const degree = Number(value)
  return Number.isFinite(degree) && Math.abs(degree) <= limit ? degree : undefined
}

/**
 * 起点或终点的坐标 [经度, 纬度]：这一行给了有效的经纬度（sourceLongitude、sourceLatitude 等）时优先用，
 * 支持海外、自定义地点；否则按源端、目标端名称查内置坐标表。都没有时为 undefined，该线路不画
 */
function getCoord(dataItem, end: 'source' | 'target'): number[] | undefined {
  const longitude = toDegree(dataItem[end + 'Longitude'], 180)
  const latitude = toDegree(dataItem[end + 'Latitude'], 90)
  if (longitude !== undefined && latitude !== undefined) {
    return [longitude, latitude]
  }
  return geoCoordMap[dataItem[end]]
}

/** 数据转成起点、终点坐标的线路 */
function convertData(data) {
  let res: any[] = []
  for (let i = 0; i < data.length; i++) {
    let dataItem = data[i]
    let sourceCoord = getCoord(dataItem, 'source')
    let targetCoord = getCoord(dataItem, 'target')
    if (sourceCoord && targetCoord) {
      res.push({
        fromName: dataItem.source,
        toName: dataItem.target,
        coords: [sourceCoord, targetCoord],
        value: dataItem.value
      })
    }
  }
  return res
}

/** 按当前配置刷新图表 options */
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
  setOptionsTitle()
  setOptionsGeo()
  setOptionsSource()
  setOptionsTarget()
  setOptionsSymbol()
  setOptionsLine()
  setOptionsTooltip()
  setOptionsData()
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

/** 地图设置 */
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

/** 起点设置 */
function setOptionsSource() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[2]
  const normal = {
    show: optionsSetup.isShowSource,
    position: optionsSetup.sourceFontPosition,
    color: optionsSetup.sourceFontColor,
    fontSize: optionsSetup.sourceFontSize,
    fontWeight: optionsSetup.sourceFontWeight,
    fontStyle: optionsSetup.sourceFontStyle,
    fontFamily: optionsSetup.sourceFontFamily
  }
  const itemStyle = {
    normal: {
      color: optionsSetup.sourcePointColor
    }
  }
  series.symbolSize = optionsSetup.sourceSymbolSize
  series.label.normal = normal
  series.itemStyle = itemStyle
}

/** 终点设置 */
function setOptionsTarget() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[3]
  const normal = {
    show: optionsSetup.isShowTarget,
    position: optionsSetup.targetFontPosition,
    color: optionsSetup.targetFontColor,
    fontSize: optionsSetup.targetFontSize,
    fontWeight: optionsSetup.targetFontWeight,
    fontStyle: optionsSetup.sourceFontStyle,
    fontFamily: optionsSetup.sourceFontFamily
  }
  const itemStyle = {
    normal: {
      color: optionsSetup.targetPointColor
    }
  }
  series.symbolSize = optionsSetup.targetSymbolSize
  series.label.normal = normal
  series.itemStyle = itemStyle
}

/** 图标设置 */
function setOptionsSymbol() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[1]
  const effect = {
    show: true,
    period: setPeriod(optionsSetup),
    trailLength: 0,
    symbol: setSymbol(optionsSetup),
    symbolSize: optionsSetup.symbolSize,
    color: optionsSetup.symbolColor
  }
  series['effect'] = effect
}

/** 动效标记：飞机图形或箭头 */
function setSymbol(optionsSetup) {
  let symbol
  if (optionsSetup.symbol == 'plane') {
    symbol = planePath
  } else {
    symbol = 'arrow'
  }
  return symbol
}

/** 动效周期，飞机图形时减 1 */
function setPeriod(optionsSetup) {
  let period
  if (optionsSetup.symbol == 'plane') {
    period = optionsSetup.symbolPeriod - 1
  } else {
    period = optionsSetup.symbolPeriod
  }
  return period
}

/** 线设置 */
function setOptionsLine() {
  const optionsSetup = props.value!.setup
  const series = options.value.series[1]
  const lineStyle = {
    normal: {
      // 线条颜色
      color: optionsSetup.lineColor,
      width: optionsSetup.lineWidth,
      opacity: 0.4,
      curveness: 0.2
    }
  }
  series['lineStyle'] = lineStyle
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
    formatter: function (params, _ticket, _callback) {
      if (params.seriesType == 'effectScatter') {
        return '线路：' + params.data.name + '' + params.data.value[2]
      } else if (params.seriesType == 'lines') {
        return params.data.fromName + '>' + params.data.toName + '<br />' + params.data.value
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
  const series = options.value.series
  series[0]['data'] = convertData(val)
  series[1]['data'] = convertData(val)
  series[2]['data'] = val.map(function (dataItem) {
    const sourceCoord = getCoord(dataItem, 'source')
    if (sourceCoord && getCoord(dataItem, 'target')) {
      return {
        name: dataItem.source,
        value: sourceCoord.concat([dataItem.value])
      }
    }
  })
  series[3]['data'] = val.map(function (dataItem) {
    const targetCoord = getCoord(dataItem, 'target')
    if (getCoord(dataItem, 'source') && targetCoord) {
      return {
        name: dataItem.target,
        value: targetCoord.concat([dataItem.value])
      }
    }
  })
}

/** 渲染动态数据 */
function renderingFn(val) {
  const series = options.value.series
  series[0]['data'] = convertData(val)
  series[1]['data'] = convertData(val)
  series[2]['data'] = val.map(function (dataItem) {
    const sourceCoord = getCoord(dataItem, 'source')
    if (sourceCoord && getCoord(dataItem, 'target')) {
      return {
        name: dataItem.source,
        value: sourceCoord.concat([dataItem.value])
      }
    }
  })
  series[3]['data'] = val.map(function (dataItem) {
    const targetCoord = getCoord(dataItem, 'target')
    if (getCoord(dataItem, 'source') && targetCoord) {
      return {
        name: dataItem.target,
        value: targetCoord.concat([dataItem.value])
      }
    }
  })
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
