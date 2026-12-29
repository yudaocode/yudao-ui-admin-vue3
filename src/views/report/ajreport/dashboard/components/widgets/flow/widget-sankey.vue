<!--
  桑基图：静态数据、动态数据都是「源节点、目标节点、数值」的行，整形规则见 core/charts/flow-chart-data.ts
  （重复边合并；自环、成环的边跳过并在控制台提示，ECharts 桑基图要求无环）
-->
<script lang="ts" setup>
import type {
  SankeyLink,
  SankeyRow
} from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { SankeyChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { buildSankeyData } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { useFlowChartData } from './use-flow-chart-data'

// 宿主的 ECharts 按需注册里没有桑基图，在本组件注册（同一个 echarts/core，重复注册无副作用）
echarts.use([SankeyChart])

defineOptions({ name: 'WidgetSankey' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

const options = ref<any>({
  color: [],
  title: {},
  tooltip: { trigger: 'item' },
  series: [{ type: 'sankey', data: [], links: [] }]
})

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  options.value.color = (setup.customColor || []).map((item) => item.color)
  options.value.title = {
    text: setup.text,
    show: setup.isShowTitle,
    left: setup.titleLeft,
    top: setup.titleTop + '%',
    textStyle: { color: setup.textColor, fontSize: setup.textFontSize }
  }
  options.value.tooltip = {
    trigger: 'item',
    show: setup.isShowTooltip,
    backgroundColor: setup.tooltipBackgroundColor,
    textStyle: { color: setup.tooltipColor, fontSize: setup.tooltipFontSize }
  }
  const series = options.value.series[0]
  series.orient = setup.sankeyOrient || 'horizontal'
  series.nodeAlign = setup.sankeyNodeAlign || 'justify'
  series.nodeWidth = setup.nodeWidth
  series.nodeGap = setup.nodeGap
  series.left = setup.marginLeft
  series.right = resolveRight()
  series.top = setup.marginTop
  series.bottom = setup.marginBottom
  series.emphasis = { focus: 'adjacency' }
  series.label = {
    show: setup.isShow,
    color: setup.fontColor,
    fontSize: setup.fontSize,
    formatter: setup.isShowValue ? '{b}: {c}' : '{b}'
  }
  series.lineStyle = {
    color: setup.sankeyLineColor || 'gradient',
    opacity: (setup.lineOpacity ?? 40) / 100,
    curveness: (setup.lineCurveness ?? 50) / 100
  }
}

/**
 * 右边距：取配置值，但不小于最末一列（只进不出的节点）标签的宽度。
 * 横向时标签在节点右侧，配置的右边距（缺省 60，旧大屏已保存）放不下较长的名称或「名称: 数值」时，
 * 标签会被画布右边缘裁掉；最多预留组件宽度的 40%，避免名称过长把图挤没。未配置（ECharts 缺省 20%）时不处理
 */
function resolveRight() {
  const setup = props.value!.setup
  const right = setup.marginRight
  if (
    right === null ||
    right === '' ||
    !Number.isFinite(Number(right)) ||
    setup.isShow === false ||
    (setup.sankeyOrient || 'horizontal') !== 'horizontal'
  ) {
    return right
  }
  const links: SankeyLink[] = options.value.series[0].links || []
  const sources = new Set(links.map((link) => link.source))
  const sinks = new Map<string, number>() // 只进不出的节点 → 流入合计（标签里的数值）
  links.forEach((link) => {
    if (!sources.has(link.target)) {
      sinks.set(link.target, (sinks.get(link.target) || 0) + link.value)
    }
  })
  const font = `${Number(setup.fontSize) || 12}px sans-serif`
  let labelWidth = 0
  sinks.forEach((value, name) => {
    const text = setup.isShowValue ? `${name}: ${value}` : name
    labelWidth = Math.max(labelWidth, echarts.format.getTextRect(text, font).width)
  })
  // 标签与节点的间距 5（ECharts 缺省）+ 留白 4
  const need = Math.ceil(labelWidth) + 9
  const width = Number(props.value!.position?.width)
  return Math.max(Number(right), width > 0 ? Math.min(need, Math.floor(width * 0.4)) : need)
}

/** 静态数据和动态数据（已整理成行数组，见 useFlowChartData）按同一规则整形 */
function renderingFn(rows: unknown[]) {
  const { nodes, links, dropped } = buildSankeyData(rows as SankeyRow[])
  if (dropped.length) {
    console.warn('桑基图不支持环路，已跳过以下连线', dropped)
  }
  options.value.series[0].data = nodes
  options.value.series[0].links = links
  options.value.series[0].right = resolveRight() // 末列标签随数据变化
}

/** 样式配置变化只刷新 options；数据配置变化由 useFlowChartData 重新取数 */
watch(
  () => props.value!.setup,
  () => editorOptions(),
  { deep: true }
)

editorOptions()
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
