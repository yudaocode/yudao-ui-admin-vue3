<!--
  桑基图：静态数据、动态数据都是「源节点、目标节点、数值」的行，整形规则见 core/charts/flowChartData.ts
  （重复边合并；自环、成环的边跳过并在控制台提示，ECharts 桑基图要求无环）
-->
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

<script lang="ts" setup>
import { SankeyChart } from 'echarts/charts'
import echarts from '@/plugins/echarts'
import { Echart } from '@/components/Echart'
import { useFlowChartData } from './useFlowChartData'
import {
  buildSankeyData,
  type SankeyRow
} from '@/views/report/ajreport/dashboard/components/core/charts/flowChartData'

// 宿主的 ECharts 按需注册里没有桑基图，在本组件注册（同一个 echarts/core，重复注册无副作用）
echarts.use([SankeyChart])

defineOptions({ name: 'WidgetSankey' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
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
  series.right = setup.marginRight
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

/** 静态数据和动态数据（已整理成行数组，见 useFlowChartData）按同一规则整形 */
function renderingFn(rows: unknown[]) {
  const { nodes, links, dropped } = buildSankeyData(rows as SankeyRow[])
  if (dropped.length) {
    console.warn('桑基图不支持环路，已跳过以下连线', dropped)
  }
  options.value.series[0].data = nodes
  options.value.series[0].links = links
}

// 样式配置变化只刷新 options；数据配置变化由 useFlowChartData 重新取数
watch(
  () => props.value!.setup,
  () => editorOptions(),
  { deep: true }
)

editorOptions()
setOptionsData()
registerLinkageTarget() // 联动-目标组件逻辑
</script>
