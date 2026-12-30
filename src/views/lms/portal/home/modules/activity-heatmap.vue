<!-- 学习首页：近 90 天学习活跃热力图 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type { LmsPortalHomeActivityVO } from '@/api/lms/portal/home'

import dayjs from 'dayjs'
import { CalendarComponent } from 'echarts/components'

import { Echart } from '@/components/echart'
import echarts from '@/plugins/echarts'

// 热力图、视觉映射已全局注册，日历坐标系在本组件注册，不进首屏
echarts.use([CalendarComponent])

defineOptions({ name: 'LmsPortalActivityHeatmap' })

const props = defineProps<{
  data: LmsPortalHomeActivityVO[] // 每日活跃，没有学习的日期不返回
}>()

const HEATMAP_DAYS = 90 // 展示天数，含今天

const options = computed<EChartsOption>(() => {
  const end = dayjs()
  const start = end.subtract(HEATMAP_DAYS - 1, 'day')
  const maxCount = Math.max(1, ...props.data.map((item) => item.count))
  return {
    tooltip: {
      formatter: (params) => {
        const item = Array.isArray(params) ? params[0] : params
        const [date, count] = item.value as [string, number]
        return `${date}：活跃 ${count} 课时`
      }
    },
    visualMap: {
      min: 0,
      max: maxCount,
      show: false,
      inRange: { color: ['#d6e4ff', '#409eff', '#1d39c4'] }
    },
    calendar: {
      range: [start.format('YYYY-MM-DD'), end.format('YYYY-MM-DD')],
      left: 40,
      right: 16,
      top: 30,
      bottom: 10,
      cellSize: ['auto', 18],
      yearLabel: { show: false },
      monthLabel: { nameMap: 'ZH' },
      dayLabel: { nameMap: 'ZH', firstDay: 1 },
      splitLine: { show: false },
      // 没有学习的日期显示浅灰底色
      itemStyle: { color: 'rgba(144, 147, 153, 0.12)', borderColor: 'transparent', borderWidth: 2 }
    },
    series: [
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        data: props.data.map((item) => [item.date, item.count])
      }
    ]
  }
})
</script>

<template>
  <Echart :height="190" :options="options" />
</template>
