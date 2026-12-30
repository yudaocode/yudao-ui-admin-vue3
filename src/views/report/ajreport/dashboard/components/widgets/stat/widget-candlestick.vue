<!--
  K 线图：每行是「日期、开盘、收盘、最低、最高」，按用途读取（与数据集列顺序无关），整形规则见
  core/charts/stat-chart-data.ts 的 buildCandlestickData：缺值或高低不合法的日期保留位置、K 线为空。
  上涨（收盘 ≥ 开盘）、下跌颜色可配置，默认红涨绿跌
-->
<script lang="ts" setup>
import type { CandlestickRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { CandlestickChart } from 'echarts/charts'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { buildCandlestickData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildAxisStyle, buildMargin, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 宿主的 ECharts 按需注册里没有 K 线图，在本组件注册；本组件异步加载（见 registry.ts），不进首屏
echarts.use([CandlestickChart])

defineOptions({ name: 'WidgetCandlestick' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: CandlestickRow[] = []
let values: (number[] | string)[] = []
const options = ref<any>({ series: [] })

/** 提示：开、收、低、高和涨跌；空 K 线显示「数据不完整」 */
function tooltipFormatter(params) {
  const list = Array.isArray(params) ? params : [params]
  const item = list[0]
  if (!item) {
    return ''
  }
  const value = values[item.dataIndex]
  if (!Array.isArray(value)) {
    return `${encodeHTML(item.name)}<br/>数据不完整`
  }
  const [open, close, low, high] = value
  const trend = close >= open ? '涨' : '跌'
  return [
    `${encodeHTML(item.name)}（${trend}）`,
    `开盘：${open}`,
    `收盘：${close}`,
    `最低：${low}`,
    `最高：${high}`
  ].join('<br/>')
}

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  const data = buildCandlestickData(rows)
  values = data.values
  if (data.invalid) {
    console.warn(`K 线图有 ${data.invalid} 行开收高低不完整或最高、最低不合法，已留空`)
  }
  const up = setup.upColor || '#F56C6C'
  const down = setup.downColor || '#2EC7A0'
  const axisStyle = buildAxisStyle(setup)
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      trigger: 'axis',
      axisPointer: { type: 'cross' },
      formatter: tooltipFormatter
    }),
    grid: { ...buildMargin(setup), containLabel: true },
    xAxis: {
      type: 'category',
      data: data.categories,
      boundaryGap: true,
      axisLabel: axisStyle.axisLabel,
      axisLine: axisStyle.axisLine
    },
    yAxis: { type: 'value', scale: true, ...axisStyle },
    series: [
      {
        type: 'candlestick',
        data: data.values,
        barMaxWidth: setup.candleMaxWidth || 24,
        itemStyle: { color: up, color0: down, borderColor: up, borderColor0: down }
      }
    ]
  }
}

/** 渲染静态或动态数据的行 */
function renderingFn(list: unknown[]) {
  rows = list as CandlestickRow[]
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
