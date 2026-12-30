<!--
  平行坐标：每行是一条折线，name 为折线名称，其余键各是一根坐标轴（动态数据按字段用途「坐标轴」的字段顺序），
  整形规则见 core/charts/stat-chart-data.ts 的 buildParallelData：有非数字值的轴按分类轴，缺值在该轴断开、不补 0
-->
<script lang="ts" setup>
import type { ParallelRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { ParallelChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { buildParallelData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildColors, buildMargin, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 平行坐标系已全局注册，平行坐标系列在本组件注册；本组件异步加载（见 registry.ts），不进首屏
echarts.use([ParallelChart])

defineOptions({ name: 'WidgetParallel' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: ParallelRow[] = []
const options = ref<any>({ series: [] })

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { axes, series } = buildParallelData(rows)
  const colors = buildColors(setup)
  const axisColor = setup.axisLabelColor || '#c0c4cc'
  const margin = buildMargin(setup)
  options.value = {
    color: colors,
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      formatter: (params) =>
        [encodeHTML(params.seriesName)]
          .concat(
            axes.map(
              (axis, i) => `${encodeHTML(axis.name)}：${encodeHTML(params.value?.[i] ?? '--')}`
            )
          )
          .join('<br/>')
    }),
    legend: {
      show: setup.isShowLegend !== false,
      bottom: 4,
      type: 'scroll',
      textStyle: { color: setup.fontColor }
    },
    parallel: {
      ...margin,
      parallelAxisDefault: {
        nameLocation: 'end',
        nameGap: 14,
        nameTextStyle: { color: setup.fontColor, fontSize: setup.fontSize },
        axisLine: { lineStyle: { color: setup.axisLineColor || '#5b6b7f' } },
        axisLabel: { color: axisColor, fontSize: setup.axisFontSize || 12 },
        splitLine: { show: false }
      }
    },
    parallelAxis: axes.map((axis, dim) =>
      axis.type === 'category'
        ? { dim, name: axis.name, type: 'category', data: axis.data }
        : { dim, name: axis.name, type: 'value', scale: true }
    ),
    series: series.map((item) => ({
      name: item.name,
      type: 'parallel',
      data: [item.values],
      smooth: !!setup.parallelSmooth,
      lineStyle: { width: setup.parallelLineWidth || 2, opacity: (setup.lineOpacity ?? 85) / 100 },
      emphasis: { lineStyle: { width: (setup.parallelLineWidth || 2) + 2, opacity: 1 } }
    }))
  }
}

/** 渲染静态或动态数据的行 */
function renderingFn(list: unknown[]) {
  rows = list as ParallelRow[]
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
