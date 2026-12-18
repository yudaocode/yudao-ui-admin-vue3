<!--
  矩形树图：静态数据、动态数据都是「路径、数值」的行，路径用 / 分隔各级，整形规则见 core/charts/flowChartData.ts
  （同一路径相加，父级为自身数值与子级之和）。排序交给 ECharts 的 sort
-->
<script lang="ts" setup>
import type { TreemapRow } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { TreemapChart } from 'echarts/charts'
import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { useFlowChartData } from './use-flow-chart-data'
import { buildTreemapData } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

// 宿主的 ECharts 按需注册里没有矩形树图，在本组件注册（同一个 echarts/core，重复注册无副作用）
echarts.use([TreemapChart])

defineOptions({ name: 'WidgetTreemap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

/** 「排序」配置 → ECharts treemap 的 sort：数据顺序为 false，缺省按降序（ECharts 默认） */
const TREEMAP_SORT = { desc: 'desc', asc: 'asc', none: false }

const options = ref<any>({
  color: [],
  title: {},
  tooltip: { trigger: 'item' },
  series: [{ type: 'treemap', data: [] }]
})

/**
 * 提示：完整路径和数值，如「华东 / 江苏 / 南京：150」。
 * ECharts 把 formatter 返回的字符串当 HTML 显示，路径、数值来自数据，按文字编码后再拼接
 */
function tooltipFormatter(params) {
  const path = (params.treePathInfo || [])
    .slice(1)
    .map((item) => item.name)
    .join(' / ')
  return echarts.format.encodeHTML(`${path || params.name}：${params.value}`)
}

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
    textStyle: { color: setup.tooltipColor, fontSize: setup.tooltipFontSize },
    formatter: tooltipFormatter
  }
  const series = options.value.series[0]
  series.sort = setup.treemapSort in TREEMAP_SORT ? TREEMAP_SORT[setup.treemapSort] : 'desc'
  // 下钻关闭时点击不放大、不显示面包屑、不缩放平移，整张图固定显示全部层级
  series.nodeClick = setup.treemapDrill ? 'zoomToNode' : false
  series.breadcrumb = { show: !!setup.treemapDrill }
  series.roam = false
  series.left = setup.marginLeft
  series.right = setup.marginRight
  series.top = setup.marginTop
  series.bottom = setup.marginBottom
  series.label = {
    show: setup.isShow,
    color: setup.fontColor,
    fontSize: setup.fontSize,
    formatter: setup.isShowValue ? '{b}\n{c}' : '{b}'
  }
  series.itemStyle = {
    borderColor: setup.treemapBorderColor,
    gapWidth: setup.treemapGapWidth
  }
}

/** 静态数据和动态数据（已整理成行数组，见 useFlowChartData）按同一规则整形 */
function renderingFn(rows: unknown[]) {
  options.value.series[0].data = buildTreemapData(rows as TreemapRow[])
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
