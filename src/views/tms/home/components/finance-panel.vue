<!-- 首页经营数据与趋势 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type { TmsHomeFinanceRespVO } from '@/api/tms/home'

import { getFinanceTrend } from '@/api/tms/home'
import { TmsHomeTrendMonthOptions } from '@/utils/constants'
import { fenToYuan, formatFenToYuan } from '@/utils/number'

defineOptions({ name: 'TmsHomeFinancePanel' })

const loading = ref(true)
const months = ref(6)
const trend = ref<TmsHomeFinanceRespVO[]>([])
const summary = computed(() => trend.value[trend.value.length - 1]) // 趋势的最后一项为本月
const options = computed<EChartsOption>(() => ({
  grid: { bottom: 20, containLabel: true, left: 10, right: 10 },
  legend: { data: ['应收', '应付', '单票平均毛利'], top: 0 },
  tooltip: { trigger: 'axis' },
  xAxis: { data: trend.value.map((item) => item.month), type: 'category' },
  yAxis: [
    { name: '金额(元)', type: 'value' },
    { name: '单票毛利(元)', type: 'value' }
  ],
  series: [
    {
      name: '应收',
      type: 'bar',
      data: trend.value.map((item) => fenToYuan(item.receivableAmount))
    },
    { name: '应付', type: 'bar', data: trend.value.map((item) => fenToYuan(item.payableAmount)) },
    {
      name: '单票平均毛利',
      type: 'line',
      yAxisIndex: 1,
      data: trend.value.map((item) =>
        item.avgProfitPerTicket == null ? null : fenToYuan(item.avgProfitPerTicket)
      )
    }
  ]
}))

/** 加载经营趋势 */
async function loadTrend() {
  loading.value = true
  try {
    trend.value = await getFinanceTrend(months.value)
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadTrend)
</script>

<template>
  <ElCard v-loading="loading" shadow="never">
    <template #header>
      <div class="flex items-center justify-between">
        <span>本月经营与趋势</span>
        <ElRadioGroup v-model="months" @change="loadTrend">
          <ElRadioButton
            v-for="item in TmsHomeTrendMonthOptions"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadioButton>
        </ElRadioGroup>
      </div>
    </template>
    <ElRow v-if="summary" :gutter="16" class="mb-16px">
      <ElCol :span="8">
        <ElStatistic :value="formatFenToYuan(summary.receivableAmount)" title="本月应收(元)" />
      </ElCol>
      <ElCol :span="8">
        <ElStatistic :value="formatFenToYuan(summary.payableAmount)" title="本月应付，含分摊(元)" />
      </ElCol>
      <ElCol :span="8">
        <ElStatistic
          :value="formatFenToYuan(summary.avgProfitPerTicket)"
          title="单票平均毛利(元)"
        />
      </ElCol>
    </ElRow>
    <Echart :height="320" :options="options" />
  </ElCard>
</template>
