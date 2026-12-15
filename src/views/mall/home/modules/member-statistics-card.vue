<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import dayjs from 'dayjs'

import { getMemberRegisterCountList } from '@/api/mall/statistics/member'
import { CardTitle } from '@/components/card'
import { formatDate } from '@/utils/date'

/** 会员用户统计卡片 */
defineOptions({ name: 'MemberStatisticsCard' })

const loading = ref(true)
const lineChartOptions = reactive<EChartsOption>({
  dataset: {
    dimensions: ['date', 'count'],
    source: []
  },
  grid: {
    left: 20,
    right: 20,
    bottom: 20,
    top: 80,
    containLabel: true
  },
  legend: {
    top: 50
  },
  series: [{ name: '注册量', type: 'line', smooth: true, areaStyle: {} }],
  toolbox: {
    feature: {
      // 数据区域缩放
      dataZoom: {
        yAxisIndex: false // Y轴不缩放
      },
      brush: {
        type: ['lineX', 'clear'] // 区域缩放按钮、还原按钮
      },
      saveAsImage: { show: true, name: '会员统计' } // 保存为图片
    }
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'cross'
    },
    padding: [5, 10]
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    axisTick: {
      show: false
    },
    axisLabel: {
      formatter: (date: string) => formatDate(date, 'MM-DD')
    }
  },
  yAxis: {
    axisTick: {
      show: false
    }
  }
}) as EChartsOption

/** 加载会员注册量数据 */
async function loadMemberRegisterCountList() {
  loading.value = true
  try {
    // 查询最近一月数据
    const beginTime = dayjs().subtract(30, 'd').startOf('d')
    const endTime = dayjs().endOf('d')
    const list = await getMemberRegisterCountList(beginTime, endTime)
    // 更新 Echarts 数据
    if (lineChartOptions.dataset && lineChartOptions.dataset['source']) {
      lineChartOptions.dataset['source'] = list
    }
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  loadMemberRegisterCountList()
})
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <CardTitle title="用户统计" />
    </template>
    <!-- 折线图 -->
    <Echart :height="300" :options="lineChartOptions" />
  </el-card>
</template>
