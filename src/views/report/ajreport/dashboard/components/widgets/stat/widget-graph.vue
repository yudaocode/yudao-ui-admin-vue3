<!--
  关系图：静态数据、动态数据都是「源节点、目标节点、权重、分类」的行，整形规则见 core/charts/stat-chart-data.ts 的 buildGraphData
  （目标为空的行是孤立节点；重复边合并；自环只登记节点）。节点大小按连线数在最小、最大尺寸间缩放
-->
<script lang="ts" setup>
import type { GraphRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { GraphChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { buildGraphData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildColors, buildMargin, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 宿主的 ECharts 按需注册里没有关系图，在本组件注册；本组件异步加载（见 registry.ts），不进首屏
echarts.use([GraphChart])

defineOptions({ name: 'WidgetGraph' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: GraphRow[] = []
const options = ref<any>({ series: [] })

/** 提示：节点显示名称和连线数，连线显示「源 → 目标」和权重 */
function tooltipFormatter(params) {
  if (params.dataType === 'edge') {
    const { source, target, value } = params.data
    return (
      encodeHTML(`${source} → ${target}`) + (value !== undefined ? `：${encodeHTML(value)}` : '')
    )
  }
  return `${encodeHTML(params.name)}<br/>连线数：${params.data.degree}`
}

/**
 * 力导向的斥力、边长按组件尺寸缩放（配置值对应缺省尺寸 600×400）：力导向布局的范围是绝对像素、不随组件大小变化，
 * 不缩放时组件放大后节点团只占画布中间一小块、标签挤在一起，缩小后又会顶到标题和图例。
 * 节点间距约与边长、斥力的平方根成正比，所以边长乘 k、斥力乘 k²
 */
function getForceScale() {
  const { width, height } = props.value!.position || {}
  const k = Math.min(Number(width) / 600, Number(height) / 400)
  return Number.isFinite(k) && k > 0 ? Math.min(Math.max(k, 0.5), 3) : 1
}

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { nodes, links, categories } = buildGraphData(rows)
  const colors = buildColors(setup)
  const minSize = Number(setup.nodeSizeMin) || 16
  const maxSize = Math.max(Number(setup.nodeSizeMax) || 48, minSize)
  const maxDegree = Math.max(1, ...nodes.map((node) => node.degree))
  const margin = buildMargin(setup)
  const directed = setup.graphDirected !== false
  const forceScale = getForceScale()
  options.value = {
    color: colors,
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, { formatter: tooltipFormatter }),
    legend: {
      show: setup.isShowLegend !== false && categories.length > 0,
      bottom: 4,
      textStyle: { color: setup.fontColor }
    },
    series: [
      {
        type: 'graph',
        layout: setup.graphLayout === 'circular' ? 'circular' : 'force',
        roam: setup.graphRoam !== false,
        draggable: setup.graphLayout !== 'circular',
        ...margin,
        data: nodes.map((node) => ({
          name: node.name,
          degree: node.degree,
          category: node.category,
          // 没有分类的节点用第一个颜色
          itemStyle: node.category === undefined ? { color: colors[0] } : undefined,
          symbolSize: minSize + ((maxSize - minSize) * node.degree) / maxDegree
        })),
        links,
        categories,
        force: {
          repulsion: (Number(setup.graphRepulsion) || 400) * forceScale * forceScale,
          edgeLength: (Number(setup.graphEdgeLength) || 110) * forceScale,
          layoutAnimation: true
        },
        circular: { rotateLabel: true },
        edgeSymbol: directed ? ['none', 'arrow'] : ['none', 'none'],
        edgeSymbolSize: 8,
        label: {
          show: setup.isShow !== false,
          position: 'right',
          color: setup.fontColor,
          fontSize: setup.fontSize
        },
        edgeLabel: {
          show: !!setup.isShowValue,
          color: setup.fontColor,
          fontSize: Math.max((Number(setup.fontSize) || 12) - 2, 10),
          formatter: (params) => (params.data.value === undefined ? '' : String(params.data.value))
        },
        lineStyle: {
          color: setup.graphLineColor || 'source',
          opacity: (setup.lineOpacity ?? 50) / 100,
          width: 1.5,
          curveness: (setup.lineCurveness ?? 10) / 100
        },
        emphasis: { focus: 'adjacency', lineStyle: { width: 3 } }
      }
    ]
  }
}

/** 渲染静态或动态数据的行 */
function renderingFn(list: unknown[]) {
  rows = list as GraphRow[]
  editorOptions()
}

/** 尺寸变化时力导向参数随之缩放 */
watch(
  () => [props.value!.setup, props.value!.position?.width, props.value!.position?.height],
  () => editorOptions(),
  { deep: true }
)

setOptionsData()
registerLinkageTarget() // 联动-目标组件逻辑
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
