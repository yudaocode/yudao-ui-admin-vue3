<!--
  旭日图：与矩形树图同为「路径、数值」的行（路径用 / 分隔各级），直接复用 core/charts/flow-chart-data.ts 的 buildTreemapData
  （同一路径相加，父级为自身数值与子级之和；空段忽略）。数值为 0 的分支保留在数据里，扇区角度为 0
-->
<script lang="ts" setup>
import type { TreemapRow } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { SunburstChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { buildTreemapData } from '@/views/report/ajreport/dashboard/components/core/charts/flow-chart-data'

import { useFlowChartData } from './use-flow-chart-data'
import { buildColors, buildTitle, buildTooltip, encodeHTML } from '../stat/stat-options'

// 宿主的 ECharts 按需注册里没有旭日图，在本组件注册；本组件异步加载（见 registry.ts），不进首屏
echarts.use([SunburstChart])

defineOptions({ name: 'WidgetSunburst' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

const SUNBURST_SORT = {
  desc: 'desc',
  asc: 'asc',
  none: null
} // 「排序」配置对应 ECharts sunburst 的 sort

let data: ReturnType<typeof buildTreemapData> = []
const options = ref<any>({ series: [] })

/** 提示：完整路径、数值和占上一级的百分比 */
function tooltipFormatter(params) {
  const path = (params.treePathInfo || [])
    .slice(1)
    .map((item) => item.name)
    .join(' / ')
  const info = params.treePathInfo || []
  const parent = info[info.length - 2]
  const parentValue = parent ? Number(parent.value) : 0
  const percent =
    parentValue > 0 ? `（占上级 ${((Number(params.value) / parentValue) * 100).toFixed(1)}%）` : ''
  return encodeHTML(`${path || params.name}：${params.value}${percent}`)
}

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  const inner = Math.min(Math.max(Number(setup.sunburstInnerRadius ?? 12), 0), 80)
  options.value = {
    color: buildColors(setup),
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, { formatter: tooltipFormatter }),
    series: [
      {
        type: 'sunburst',
        data,
        radius: [inner + '%', (setup.sunburstOuterRadius ?? 88) + '%'],
        center: ['50%', '55%'],
        sort: setup.sunburstSort in SUNBURST_SORT ? SUNBURST_SORT[setup.sunburstSort] : 'desc',
        // 下钻关闭时点击不放大，整张图固定显示全部层级
        nodeClick: setup.sunburstDrill ? 'rootToNode' : false,
        label: {
          show: setup.isShow !== false,
          color: setup.fontColor,
          fontSize: setup.fontSize,
          minAngle: 8,
          rotate: 'radial',
          formatter: setup.isShowValue ? '{b}\n{c}' : '{b}'
        },
        itemStyle: {
          borderColor: setup.sunburstBorderColor || '#0e1a2b',
          borderWidth: setup.sunburstBorderWidth ?? 1
        },
        emphasis: { focus: 'ancestor' }
      }
    ]
  }
}

/** 渲染静态或动态数据的行 */
function renderingFn(rows: unknown[]) {
  data = buildTreemapData(rows as TreemapRow[])
  editorOptions()
}

watch(
  () => props.value!.setup,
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
