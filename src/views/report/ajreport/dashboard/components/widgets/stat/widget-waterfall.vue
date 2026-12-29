<!--
  瀑布图：静态数据、动态数据都是「名称、数值、类型（可选）」的行，累计规则见 core/charts/stat-chart-data.ts 的 buildWaterfallData
  （首行期初、增减累计、合计柱、自动追加期末）。透明垫底系列 + 正、负两段堆叠，累计跨过 0 时也画在正确位置
-->
<script lang="ts" setup>
import type {
  WaterfallBar,
  WaterfallRow
} from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { Echart } from '@/components/echart'
import {
  buildWaterfallData,
  EMPTY_VALUE,
  toWaterfallSeries
} from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import {
  buildAxisStyle,
  buildMargin,
  buildTitle,
  buildTooltip,
  encodeHTML,
  formatValue
} from './stat-options'

defineOptions({ name: 'WidgetWaterfall' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: WaterfallRow[] = [] // 最近一次的数据行：改「首行为期初」等配置时按新配置重算，不重新取数
let bars: WaterfallBar[] = []

const options = ref<any>({
  title: {},
  tooltip: {},
  grid: {},
  xAxis: { type: 'category', data: [] },
  yAxis: { type: 'value' },
  series: []
})

/** 柱子颜色：期初、合计一色，增加、减少各一色 */
function barColor(bar: WaterfallBar, setup: Record<string, any>) {
  return bar.kind === 'increase'
    ? setup.increaseColor || '#36CBCB'
    : bar.kind === 'decrease'
      ? setup.decreaseColor || '#F56C6C'
      : setup.totalColor || '#409EFF'
}

/** 柱顶文字：期初、合计为累计值，增减带正负号 */
function barLabel(bar: WaterfallBar) {
  return bar.kind === 'increase'
    ? '+' + formatValue(bar.change)
    : bar.kind === 'decrease'
      ? formatValue(bar.change)
      : formatValue(bar.end)
}

/** 提示：名称、本行变化、变化后的累计 */
function tooltipFormatter(params) {
  const list = Array.isArray(params) ? params : [params]
  const bar = bars[list[0]?.dataIndex]
  if (!bar) {
    return ''
  }
  const kindText = { start: '期初', increase: '增加', decrease: '减少', total: '合计' }[bar.kind]
  const lines = [encodeHTML(bar.name), `${kindText}：${encodeHTML(barLabel(bar))}`]
  if (bar.kind === 'increase' || bar.kind === 'decrease') {
    lines.push(`累计：${encodeHTML(formatValue(bar.end))}`)
  }
  return lines.join('<br/>')
}

/** 按当前配置和最近一次的数据行刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  bars = buildWaterfallData(rows, {
    firstAsStart: setup.waterfallFirstAsStart !== false,
    appendTotal: setup.waterfallAppendTotal !== false,
    totalName: setup.waterfallTotalName
  })
  const { categories, assist, positive, negative } = toWaterfallSeries(bars)
  const axisStyle = buildAxisStyle(setup)
  const labelShow = setup.isShow !== false
  const label = { color: setup.fontColor, fontSize: setup.fontSize }
  // 柱顶文字只标一次：有正半段标在正半段顶端，只有负半段时标在底端
  const segment = (values: (number | string)[], positiveSide: boolean) =>
    values.map((value, index) => {
      const bar = bars[index]
      const show =
        labelShow && value !== EMPTY_VALUE && (positiveSide || positive[index] === EMPTY_VALUE)
      return {
        value,
        itemStyle: { color: barColor(bar, setup), borderRadius: 2 },
        label: {
          show,
          position: positiveSide ? 'top' : 'bottom',
          formatter: () => barLabel(bar),
          ...label
        }
      }
    })
  const barWidth = (setup.waterfallBarWidth ?? 50) + '%'
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: tooltipFormatter
    }),
    grid: { ...buildMargin(setup), containLabel: true },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: { ...axisStyle.axisLabel, interval: 0 },
      axisLine: axisStyle.axisLine
    },
    yAxis: { type: 'value', ...axisStyle },
    series: [
      {
        name: 'assist',
        type: 'bar',
        stack: 'waterfall',
        silent: true,
        barWidth,
        itemStyle: { color: 'transparent', borderColor: 'transparent' },
        emphasis: { disabled: true },
        tooltip: { show: false },
        data: assist
      },
      {
        name: 'positive',
        type: 'bar',
        stack: 'waterfall',
        barWidth,
        data: segment(positive, true)
      },
      {
        name: 'negative',
        type: 'bar',
        stack: 'waterfall',
        barWidth,
        data: segment(negative, false)
      }
    ]
  }
}

/** 静态数据和动态数据（已整理成行数组，见 useFlowChartData）按同一规则整形 */
function renderingFn(list: unknown[]) {
  rows = list as WaterfallRow[]
  editorOptions()
}

/** 样式配置变化只按最近一次的数据重算 options；数据配置变化由 useFlowChartData 重新取数 */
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
