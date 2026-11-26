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
  mapName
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
    seriesIndex: 0, // 只映射数据所在的 map 系列；立体样式的侧面是 geo 组件，不参与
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
  const styleChanged = setOptionsStyle()
  setOptionsData()
  if (styleChanged) {
    // 换了对象，Echart 按 not-merge="auto" 整体替换：合并模式删不掉多出的侧面图层和布局项
    options.value = { ...options.value }
  }
  mapReady.value = true
}

// 地图样式：flat 平面（默认，旧配置没有该项也按平面）、stereo 立体
const MAP_STYLE_STEREO = 'stereo'
const DEFAULT_STEREO_SIDE_COLOR = '#1E5A8E'
// 立体样式的尺寸都按容器短边的比例（ECharts 的 layoutSize 也相对短边），窄高、宽矮的组件里侧面厚度与地图大小一致：
// 顶面（地图）高度占短边的 88%（全国图宽高比含 aspectScale 约 0.92，宽也不超出）；两层侧面逐层下移短边的 2%、4%
const STEREO_SIZE = 0.88
const STEREO_DEPTHS = [0.04, 0.02] // 先画最底层
let appliedStereo = false // 当前 options 是否为立体样式

/**
 * 立体样式的一层侧面：与顶面同形状的 geo，静默，不承载数据、不响应鼠标、不显示标签和 tooltip；
 * 境界线只由顶面绘制，侧面不画（否则断续线错位重影）
 */
function stereoSideGeo(layoutCenter: (string | number)[], color: string, opacity: number) {
  return {
    map: mapName('china'),
    regions: [{ ...boundaryRegion(), itemStyle: { opacity: 0 } }],
    show: true,
    roam: false,
    silent: true,
    aspectScale: 0.75,
    layoutCenter,
    layoutSize: STEREO_SIZE * 100 + '%',
    label: { show: false },
    tooltip: { show: false },
    itemStyle: { areaColor: color, borderColor: color, borderWidth: 1, opacity },
    z: 0
  }
}

/**
 * 平面/立体样式：立体时在顶面（数据 map 系列 + 发光边界 geo）下叠两层侧面 geo，按组件的宽高（position）定位，
 * 改尺寸时随配置重算；平面时恢复原有默认布局。返回本次样式是否与当前 options 不同
 */
function setOptionsStyle(): boolean {
  const optionsSetup = props.value!.setup
  const stereo = optionsSetup.mapStyle === MAP_STYLE_STEREO
  const baseGeo = options.value.geo[options.value.geo.length - 1]
  const series = options.value.series[0]
  if (stereo) {
    const sideColor = optionsSetup.stereoSideColor || DEFAULT_STEREO_SIDE_COLOR
    const height = Number(props.value!.position.height)
    const shortSide = Math.min(Number(props.value!.position.width), height)
    // 顶面中心上移最大厚度的一半：顶面连同侧面整体在容器里垂直居中
    const topY = (height - shortSide * STEREO_DEPTHS[0]) / 2
    const centerAt = (depth: number) => ['50%', topY + shortSide * depth]
    const topLayout = { layoutCenter: centerAt(0), layoutSize: STEREO_SIZE * 100 + '%' }
    Object.assign(series, topLayout)
    Object.assign(baseGeo, topLayout, { z: 1 })
    options.value.geo = [
      stereoSideGeo(centerAt(STEREO_DEPTHS[0]), sideColor, 0.6),
      stereoSideGeo(centerAt(STEREO_DEPTHS[1]), sideColor, 1),
      baseGeo
    ]
  } else {
    delete series.layoutCenter
    delete series.layoutSize
    // 恢复初始配置：geo 只有 layoutSize、没有 layoutCenter 时 ECharts 按默认布局，与 map 系列重合
    delete baseGeo.layoutCenter
    baseGeo.layoutSize = '80%'
    delete baseGeo.z
    options.value.geo = [baseGeo]
  }
  const changed = stereo !== appliedStereo
  appliedStereo = stereo
  return changed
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

/** 写入地图数据：区域名直接用全国图 china.json 的名称；末尾追加境界线配置（不参与 visualMap 最大值） */
function setSeriesData(val) {
  options.value.series[0].data = [...val, boundaryRegion()]
  options.value.visualMap.max = Math.max(...val.map(({ value }) => value))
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
