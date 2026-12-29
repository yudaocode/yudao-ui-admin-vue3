<!--
  极坐标柱：每行是「名称、数值」，整形见 core/charts/stat-chart-data.ts 的 buildPolarBarData（数值不是数字的保留位置、柱子为空）。
  方向：径向（每个名称占一个角度扇区，柱子从内向外）或环形（每个名称一圈，柱子沿圆周）。
  径向刻度默认放在 0° 方向并隐藏与柱子重叠的分隔线，避免刻度文字压在柱子上
-->
<script lang="ts" setup>
import type { PolarBarRow } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { Echart } from '@/components/echart'
import { buildPolarBarData } from '@/views/report/ajreport/dashboard/components/core/charts/stat-chart-data'

import { useFlowChartData } from '../flow/use-flow-chart-data'
import { buildColors, buildTitle, buildTooltip, encodeHTML } from './stat-options'

// 柱状图、极坐标系已全局注册，本组件不额外注册图型

defineOptions({ name: 'WidgetPolarBar' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { styleObj, registerLinkageTarget, setOptionsData } = useFlowChartData(props, renderingFn)

let rows: PolarBarRow[] = []
const options = ref<any>({ series: [] })

/** 数字框清空时为 undefined（按数据自动） */
function toMax(value: unknown) {
  return value === null || value === undefined || value === '' || !(Number(value) > 0)
    ? undefined
    : Number(value)
}

/** 按当前配置刷新图表 options */
function editorOptions() {
  const setup = props.value!.setup
  const { categories, values } = buildPolarBarData(rows)
  const colors = buildColors(setup)
  const radial = setup.polarDirection !== 'ring' // 默认径向
  const labelColor = setup.axisLabelColor || '#c0c4cc'
  const lineColor = setup.axisLineColor || '#5b6b7f'
  const showValueAxis = setup.isShowValueAxis !== false
  const categoryAxis = {
    type: 'category',
    data: categories,
    axisLabel: { color: labelColor, fontSize: setup.axisFontSize || 12, interval: 0 },
    axisLine: { lineStyle: { color: lineColor } },
    axisTick: { show: false }
  }
  const valueAxis = {
    type: 'value',
    max: toMax(setup.polarMax),
    axisLabel: { show: showValueAxis, color: labelColor, fontSize: 10, margin: 4 },
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: {
      show: setup.isShowSplitLine !== false,
      lineStyle: { color: setup.splitLineColor || 'rgba(255,255,255,0.12)' }
    }
  }
  options.value = {
    color: colors,
    title: buildTitle(setup),
    tooltip: buildTooltip(setup, {
      formatter: (params) => `${encodeHTML(params.name)}：${encodeHTML(params.value)}`
    }),
    polar: {
      radius: [(setup.polarInnerRadius ?? 15) + '%', (setup.polarOuterRadius ?? 72) + '%'],
      center: ['50%', '55%']
    },
    // 径向：角度轴为分类、半径轴为数值，数值刻度放在 0° 一侧；环形：半径轴为分类、角度轴为数值
    angleAxis: radial ? { ...categoryAxis, startAngle: 90 } : { ...valueAxis, startAngle: 90 },
    radiusAxis: radial
      ? { ...valueAxis, axisLabel: { ...valueAxis.axisLabel, inside: false } }
      : categoryAxis,
    series: [
      {
        type: 'bar',
        coordinateSystem: 'polar',
        data: values.map((value, index) => ({
          value,
          itemStyle: { color: colors.length ? colors[index % colors.length] : undefined }
        })),
        barWidth: (setup.polarBarWidth ?? 60) + '%',
        roundCap: setup.polarRoundCap !== false,
        label: {
          show: !!setup.isShowValue,
          position: radial ? 'end' : 'middle',
          color: setup.fontColor,
          fontSize: setup.fontSize
        }
      }
    ]
  }
}

/** 渲染静态或动态数据的行 */
function renderingFn(list: unknown[]) {
  rows = list as PolarBarRow[]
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
