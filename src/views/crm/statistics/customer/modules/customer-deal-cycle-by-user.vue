<script setup lang="ts">
import type { EChartsOption } from 'echarts'

import type {
  CrmStatisticsCustomerDealCycleByDateRespVO,
  CrmStatisticsCustomerDealCycleByUserRespVO,
  CrmStatisticsCustomerReqVO,
  CrmStatisticsCustomerSummaryByDateRespVO
} from '@/api/crm/statistics/customer'

import {
  getCustomerDealCycleByDate,
  getCustomerDealCycleByUser,
  getCustomerSummaryByDate
} from '@/api/crm/statistics/customer'

defineOptions({ name: 'CustomerDealCycleByUser' })

const props = defineProps<{ queryParams: CrmStatisticsCustomerReqVO }>()

const loading = ref(false)
const list = ref<CrmStatisticsCustomerDealCycleByUserRespVO[]>([])

const echartsOption = reactive<EChartsOption>({
  grid: {
    left: 20,
    right: 40, // 让 X 轴右侧显示完整
    bottom: 20,
    containLabel: true
  },
  legend: {},
  series: [
    {
      name: '成交周期(天)',
      type: 'bar',
      data: [],
      yAxisIndex: 0
    },
    {
      name: '成交客户数',
      type: 'bar',
      data: [],
      yAxisIndex: 1
    }
  ],
  toolbox: {
    feature: {
      dataZoom: {
        xAxisIndex: false // 数据区域缩放：Y 轴不缩放
      },
      brush: {
        type: ['lineX', 'clear'] // 区域缩放按钮、还原按钮
      },
      saveAsImage: { show: true, name: '成交周期分析' } // 保存为图片
    }
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow'
    }
  },
  yAxis: [
    {
      type: 'value',
      name: '成交周期(天)',
      min: 0,
      minInterval: 1 // 显示整数刻度
    },
    {
      type: 'value',
      name: '成交客户数',
      min: 0,
      minInterval: 1, // 显示整数刻度
      splitLine: {
        lineStyle: {
          type: 'dotted', // 右侧网格线虚化, 减少混乱
          opacity: 0.7
        }
      }
    }
  ],
  xAxis: {
    type: 'category',
    name: '日期',
    data: []
  }
}) as EChartsOption // 柱状图配置：纵向

/** 加载统计数据并填充图表 */
async function fetchAndFill() {
  // 1. 加载统计数据
  const customerDealCycleByDate = await getCustomerDealCycleByDate(props.queryParams)
  const customerSummaryByDate = await getCustomerSummaryByDate(props.queryParams)
  const customerDealCycleByUser = await getCustomerDealCycleByUser(props.queryParams)
  // 2.1 更新 Echarts 数据
  if (echartsOption.xAxis && echartsOption.xAxis['data']) {
    echartsOption.xAxis['data'] = customerDealCycleByDate.map(
      (s: CrmStatisticsCustomerDealCycleByDateRespVO) => s.time
    )
  }
  if (echartsOption.series && echartsOption.series[0] && echartsOption.series[0]['data']) {
    echartsOption.series[0]['data'] = customerDealCycleByDate.map(
      (s: CrmStatisticsCustomerDealCycleByDateRespVO) => s.customerDealCycle
    )
  }
  if (echartsOption.series && echartsOption.series[1] && echartsOption.series[1]['data']) {
    echartsOption.series[1]['data'] = customerSummaryByDate.map(
      (s: CrmStatisticsCustomerSummaryByDateRespVO) => s.customerDealCount
    )
  }
  // 2.2 更新列表数据
  list.value = customerDealCycleByUser
}

/** 加载统计数据 */
async function loadData() {
  loading.value = true
  try {
    await fetchAndFill()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  loadData()
})

defineExpose({ loadData })
</script>

<template>
  <!-- Echarts图 -->
  <el-card shadow="never">
    <el-skeleton :loading="loading" animated>
      <Echart :height="500" :options="echartsOption" />
    </el-skeleton>
  </el-card>

  <!-- 统计列表 -->
  <el-card shadow="never" class="mt-16px">
    <el-table v-loading="loading" :data="list">
      <el-table-column label="序号" align="center" type="index" width="80" />
      <el-table-column label="日期" align="center" prop="ownerUserName" min-width="200" />
      <el-table-column
        label="成交周期(天)"
        align="center"
        prop="customerDealCycle"
        min-width="200"
      />
      <el-table-column label="成交客户数" align="center" prop="customerDealCount" min-width="200" />
    </el-table>
  </el-card>
</template>
