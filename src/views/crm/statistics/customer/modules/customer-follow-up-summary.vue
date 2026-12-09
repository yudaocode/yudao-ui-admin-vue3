<script setup lang="ts">
import type { EChartsOption } from 'echarts'

import type {
  CrmStatisticsCustomerReqVO,
  CrmStatisticsFollowUpSummaryByDateRespVO,
  CrmStatisticsFollowUpSummaryByUserRespVO
} from '@/api/crm/statistics/customer'

import { getFollowUpSummaryByDate, getFollowUpSummaryByUser } from '@/api/crm/statistics/customer'
import { Echart } from '@/components/Echart'

defineOptions({ name: 'CustomerFollowupSummary' })

const props = defineProps<{ queryParams: CrmStatisticsCustomerReqVO }>()

const loading = ref(false)
const list = ref<CrmStatisticsFollowUpSummaryByUserRespVO[]>([])

const echartsOption = reactive<EChartsOption>({
  grid: {
    left: 20,
    right: 30, // 让 X 轴右侧显示完整
    bottom: 20,
    containLabel: true
  },
  legend: {},
  series: [
    {
      name: '跟进客户数',
      type: 'bar',
      yAxisIndex: 0,
      data: []
    },
    {
      name: '跟进次数',
      type: 'bar',
      yAxisIndex: 1,
      data: []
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
      saveAsImage: { show: true, name: '客户跟进次数分析' } // 保存为图片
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
      name: '跟进客户数',
      min: 0,
      minInterval: 1 // 显示整数刻度
    },
    {
      type: 'value',
      name: '跟进次数',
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
    axisTick: {
      alignWithLabel: true
    },
    data: []
  }
}) as EChartsOption // 柱状图配置：纵向

/** 加载统计数据并填充图表 */
async function fetchAndFill() {
  // 1. 加载统计数据
  loading.value = true
  const followUpSummaryByDate = await getFollowUpSummaryByDate(props.queryParams)
  const followUpSummaryByUser = await getFollowUpSummaryByUser(props.queryParams)
  // 2.1 更新 Echarts 数据
  if (echartsOption.xAxis && echartsOption.xAxis['data']) {
    echartsOption.xAxis['data'] = followUpSummaryByDate.map(
      (s: CrmStatisticsFollowUpSummaryByDateRespVO) => s.time
    )
  }
  if (echartsOption.series && echartsOption.series[0] && echartsOption.series[0]['data']) {
    echartsOption.series[0]['data'] = followUpSummaryByDate.map(
      (s: CrmStatisticsFollowUpSummaryByDateRespVO) => s.followUpCustomerCount
    )
  }
  if (echartsOption.series && echartsOption.series[1] && echartsOption.series[1]['data']) {
    echartsOption.series[1]['data'] = followUpSummaryByDate.map(
      (s: CrmStatisticsFollowUpSummaryByDateRespVO) => s.followUpRecordCount
    )
  }
  // 2.2 更新列表数据
  list.value = followUpSummaryByUser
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
      <el-table-column label="员工姓名" align="center" prop="ownerUserName" min-width="200" />
      <el-table-column label="跟进次数" align="right" prop="followUpRecordCount" min-width="200" />
      <el-table-column
        label="跟进客户数"
        align="right"
        prop="followUpCustomerCount"
        min-width="200"
      />
    </el-table>
  </el-card>
</template>
