<!--
  箱线图：每行是「分类 + 样本值」或「分类 + 最小、Q1、中位、Q3、最大」，整形规则见 core/charts/stat-chart-data.ts 的 buildBoxplotData
  （五值严格按用途读取、不完整或无序的行跳过；样本按四分位计算，1.5 倍四分位距外为离群点）
-->
<script lang="ts" setup>
import type { BoxplotRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { BoxplotChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { buildBoxplotData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import {
  buildAxisStyle,
  buildColors,
  buildMargin,
  buildTitle,
  buildTooltip,
  encodeHTML
} from './stat-options'

// 宿主的 ECharts 按需注册里没有箱线图，在本组件注册；本组件异步加载（见 registry.ts），不进首屏
echarts.use([BoxplotChart])

defineOptions({ name: 'WidgetBoxplot' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: BoxplotRow[] = []
const options = ref<any>({ series: [] })

const BOX_LABELS = ['最小值', '下四分位', '中位数', '上四分位', '最大值']

/** 提示：箱体显示五个统计量，离群点显示分类和值 */
function tooltipFormatter(params) {
  if (params.seriesType === 'scatter') {
    return `${encodeHTML(params.name)}<br/>离群点：${encodeHTML(params.value[1])}`
  }
  // 箱线图的 value 前面带分类下标，后五个是统计量
  const values = (params.value || []).slice(-5)
  return [encodeHTML(params.name)]
    .concat(BOX_LABELS.map((label, index) => `${label}：${encodeHTML(values[index])}`))
    .join('<br/>')
}

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { categories, boxes, outliers, invalid } = buildBoxplotData(rows)
  if (invalid) {
    console.warn(`箱线图有 ${invalid} 行缺少统计量、不是数字或五个值不是从小到大，已跳过`)
  }
  const colors = buildColors(setup)
  const color = colors[0] || '#0CD2E6'
  const axisStyle = buildAxisStyle(setup)
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, { formatter: tooltipFormatter }),
    grid: { ...buildMargin(setup), containLabel: true },
    xAxis: {
      type: 'category',
      data: categories,
      boundaryGap: true,
      axisLabel: axisStyle.axisLabel,
      axisLine: axisStyle.axisLine
    },
    yAxis: { type: 'value', scale: true, ...axisStyle },
    series: [
      {
        type: 'boxplot',
        data: boxes,
        boxWidth: [8, (setup.boxWidth ?? 40) + '%'],
        itemStyle: {
          color: setup.boxFillColor || 'rgba(12,210,230,0.25)',
          borderColor: color,
          borderWidth: 2
        }
      },
      {
        type: 'scatter',
        data: setup.isShowOutlier === false ? [] : outliers,
        symbolSize: 8,
        itemStyle: { color: setup.outlierColor || '#FFC722' }
      }
    ]
  }
}

/** 渲染静态或动态数据的行 */
function renderingFn(list: unknown[]) {
  rows = list as BoxplotRow[]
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
