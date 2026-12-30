<!--
  主题河流：每行是「日期、数值、主题」，整形规则见 core/charts/stat-chart-data.ts 的 buildThemeRiverData
  （日期无法识别、主题为空、负数的行跳过；某主题缺的日期补 0，ECharts 主题河流要求各主题日期对齐）。
  时间轴按日期显示（YYYY-MM-DD），右侧边距留给主题标签，标签默认显示在河道内
-->
<script lang="ts" setup>
import type { ThemeRiverRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { ThemeRiverChart } from 'echarts/charts'
import { SingleAxisComponent } from 'echarts/components'

import echarts from '@/plugins/echarts'
import { Echart } from '@/components/echart'
import { buildThemeRiverData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import {
  buildAxisStyle,
  buildColors,
  buildMargin,
  buildTitle,
  buildTooltip,
  encodeHTML
} from './stat-options'

// 宿主的 ECharts 按需注册里没有主题河流和单轴，在本组件注册；本组件异步加载（见 registry.ts），不进首屏
echarts.use([ThemeRiverChart, SingleAxisComponent])

defineOptions({ name: 'WidgetThemeRiver' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: ThemeRiverRow[] = []
const options = ref<any>({ series: [] })

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { data, names, invalid } = buildThemeRiverData(rows)
  if (invalid) {
    console.warn(`主题河流有 ${invalid} 行日期无法识别、主题为空或数值不是非负数，已跳过`)
  }
  const axisStyle = buildAxisStyle(setup)
  options.value = {
    color: buildColors(setup),
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { color: 'rgba(255,255,255,0.4)' } },
      formatter: (params) => {
        const list = Array.isArray(params) ? params : [params]
        if (!list.length) {
          return ''
        }
        const date = list[0].value?.[0]
        return [encodeHTML(date)]
          .concat(
            list.map(
              (item) => `${item.marker}${encodeHTML(item.value[2])}：${encodeHTML(item.value[1])}`
            )
          )
          .join('<br/>')
      }
    }),
    legend: {
      show: setup.isShowLegend !== false,
      data: names,
      top: 4,
      right: 8,
      type: 'scroll',
      textStyle: { color: setup.fontColor }
    },
    singleAxis: {
      ...buildMargin(setup),
      type: 'time',
      axisLabel: { ...axisStyle.axisLabel, formatter: '{yyyy}-{MM}-{dd}', hideOverlap: true },
      axisLine: axisStyle.axisLine,
      axisPointer: { animation: true, label: { show: true } },
      splitLine: { ...axisStyle.splitLine, show: setup.isShowSplitLine !== false }
    },
    series: [
      {
        type: 'themeRiver',
        data,
        // 标签放在河道内侧，过窄（主题少）时不溢出组件
        label: {
          show: setup.isShow !== false,
          position: 'inside',
          color: setup.fontColor,
          fontSize: setup.fontSize
        },
        emphasis: { focus: 'self' }
      }
    ]
  }
}

/** 渲染静态或动态数据的行 */
function renderingFn(list: unknown[]) {
  rows = list as ThemeRiverRow[]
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
