<!-- 近 30 天参考人次与及格率 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type { ExamHomeTrend } from '@/api/exam/home'

import { Echart } from '@/components/echart'

defineOptions({ name: 'ExamHomeTrendChart' })

const props = defineProps<{
  trends: ExamHomeTrend[] // 近 30 天的趋势
}>()

const chartOptions = computed<EChartsOption>(() => {
  const list = props.trends
  return {
    grid: { left: 50, right: 50, top: 50, bottom: 30 },
    legend: { top: 0, data: ['参考人次', '及格率'] },
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        const item = list[params[0]?.dataIndex]
        if (!item) {
          return ''
        }
        const passRate = isNoRate(item) ? '暂无出分' : `${item.passRate}%`
        return `${item.date}<br/>参考人次：${item.submitCount}<br/>已出分：${item.finishedCount} / ${item.submitCount}<br/>及格率：${passRate}`
      }
    },
    xAxis: { type: 'category', data: list.map((item) => item.date.slice(5)) },
    yAxis: [
      { type: 'value', name: '人次', minInterval: 1 },
      { type: 'value', name: '及格率', min: 0, max: 100, axisLabel: { formatter: '{value}%' } }
    ],
    series: [
      {
        name: '参考人次',
        type: 'bar',
        barMaxWidth: 18,
        data: list.map((item) => item.submitCount)
      },
      {
        name: '及格率',
        type: 'line',
        yAxisIndex: 1,
        connectNulls: false,
        // 没有出分的日期断开，和 0% 区分
        data: list.map((item) => (isNoRate(item) ? null : item.passRate!))
      }
    ]
  }
})

/** 当天是否没有出分 */
function isNoRate(item: ExamHomeTrend) {
  return item.passRate === undefined || item.passRate === null
}
</script>

<template>
  <ContentWrap title="近 30 天参考人次与及格率">
    <Echart v-if="trends.length > 0" :options="chartOptions" height="320px" />
  </ContentWrap>
</template>
