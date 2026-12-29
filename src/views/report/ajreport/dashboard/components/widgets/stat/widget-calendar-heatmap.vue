<!--
  日历热力图：每行是「日期、数值」，按日期和色阶填充日历（与日期选择组件 widget-calendar 无关、互不影响），
  整形规则见 core/charts/stat-chart-data.ts 的 buildCalendarHeatmapData：不存在的日期（如 2023-02-29）跳过、闰日保留，
  没有数据的日子按「无观测」显示底色，不补 0。范围可配置为年份（YYYY）或月份（YYYY-MM），留空时按数据自动
-->
<script lang="ts" setup>
import type { CalendarHeatmapRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { CalendarComponent } from 'echarts/components'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { buildCalendarHeatmapData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildColors, buildMargin, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 热力图、视觉映射已全局注册，日历坐标系在本组件注册；本组件异步加载（见 registry.ts），不进首屏
echarts.use([CalendarComponent])

defineOptions({ name: 'WidgetCalendarHeatmap' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: CalendarHeatmapRow[] = []
const options = ref<any>({ series: [] })

/** 配置的范围：YYYY 或 YYYY-MM 原样交给 ECharts；其余（留空、格式不对）为 null，按数据自动 */
function toRange(value: unknown) {
  const text = String(value ?? '').trim()
  return /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(text) ? text : null
}

/** 数字框清空时为 null */
function toLimit(value: unknown) {
  return value === null || value === undefined || value === '' || !Number.isFinite(Number(value))
    ? null
    : Number(value)
}

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { data, range, min, max, invalid } = buildCalendarHeatmapData(rows)
  if (invalid) {
    console.warn(`日历热力图有 ${invalid} 行日期无法识别、日期不存在或数值不是数字，已跳过`)
  }
  const colors = buildColors(setup)
  const visualMin = toLimit(setup.visualMin) ?? min
  const visualMax = Math.max(toLimit(setup.visualMax) ?? max, visualMin)
  options.value = {
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      formatter: (params) => `${encodeHTML(params.value[0])}：${encodeHTML(params.value[1])}`
    }),
    visualMap: {
      show: setup.isShowVisualMap !== false,
      min: visualMin,
      max: visualMax === visualMin ? visualMin + 1 : visualMax,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: 4,
      itemHeight: 120,
      textStyle: { color: setup.fontColor },
      inRange: { color: colors.length ? colors : ['#0e3a5a', '#0CD2E6', '#FFC722', '#F56C6C'] }
    },
    calendar: {
      ...buildMargin(setup),
      range: toRange(setup.calendarRange) || range || String(new Date().getFullYear()),
      orient: setup.calendarOrient === 'vertical' ? 'vertical' : 'horizontal',
      cellSize: ['auto', 'auto'],
      yearLabel: { show: setup.isShowYearLabel !== false, color: setup.fontColor },
      monthLabel: { color: setup.fontColor, nameMap: 'ZH' },
      dayLabel: { color: setup.fontColor, nameMap: 'ZH', firstDay: 1 },
      splitLine: { lineStyle: { color: setup.calendarSplitColor || '#3a4659' } },
      // 无观测日的底色
      itemStyle: {
        color: setup.calendarEmptyColor || 'rgba(255,255,255,0.06)',
        borderColor: setup.calendarBorderColor || '#0e1a2b',
        borderWidth: 1
      }
    },
    series: [
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        data,
        label: { show: !!setup.isShowValue, color: setup.fontColor, fontSize: setup.fontSize }
      }
    ]
  }
}

/** 渲染静态或动态数据的行 */
function renderingFn(list: unknown[]) {
  rows = list as CalendarHeatmapRow[]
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
