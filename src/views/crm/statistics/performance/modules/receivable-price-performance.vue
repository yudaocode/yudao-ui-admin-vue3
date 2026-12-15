<script setup lang="ts">
import type { EChartsOption } from 'echarts'

import type {
  CrmStatisticsPerformanceReqVO,
  CrmStatisticsPerformanceRespVO
} from '@/api/crm/statistics/performance'

import { formatRatioAsPercent } from '@/utils'
import { getReceivablePricePerformance } from '@/api/crm/statistics/performance'

type TableColumn = { label: string; prop: string }
type TableRow = { title: string; [key: string]: string | number }

defineOptions({ name: 'ContractPricePerformance' })

const props = defineProps<{ queryParams: CrmStatisticsPerformanceReqVO }>()

const loading = ref(false)
const list = ref<CrmStatisticsPerformanceRespVO[]>([])

const echartsOption = reactive<EChartsOption>({
  grid: {
    left: 20,
    right: 20,
    bottom: 20,
    containLabel: true
  },
  legend: {},
  series: [
    {
      name: '当月回款金额（元）',
      type: 'line',
      data: []
    },
    {
      name: '上月回款金额（元）',
      type: 'line',
      data: []
    },
    {
      name: '去年同月回款金额（元）',
      type: 'line',
      data: []
    },
    {
      name: '环比增长率（%）',
      type: 'line',
      yAxisIndex: 1,
      data: []
    },
    {
      name: '同比增长率（%）',
      type: 'line',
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
      saveAsImage: { show: true, name: '客户总量分析' } // 保存为图片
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
      name: '金额（元）',
      axisTick: {
        show: false
      },
      axisLabel: {
        color: '#BDBDBD',
        formatter: '{value}'
      },
      /** 坐标轴轴线相关设置 */
      axisLine: {
        lineStyle: {
          color: '#BDBDBD'
        }
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: '#e6e6e6'
        }
      }
    },
    {
      type: 'value',
      name: '',
      axisTick: {
        lineStyle: {
          width: 0
        }
      },
      axisLabel: {
        color: '#BDBDBD',
        formatter: '{value}%'
      },
      /** 坐标轴轴线相关设置 */
      axisLine: {
        lineStyle: {
          color: '#BDBDBD'
        }
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: '#e6e6e6'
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

/** 加载统计数据 */
async function loadData() {
  // 1. 加载统计数据
  loading.value = true
  try {
    const performanceList = await getReceivablePricePerformance(props.queryParams)

    // 2.1 更新 Echarts 数据
    if (echartsOption.xAxis && echartsOption.xAxis['data']) {
      echartsOption.xAxis['data'] = performanceList.map(
        (s: CrmStatisticsPerformanceRespVO) => s.time
      )
    }
    if (echartsOption.series && echartsOption.series[0] && echartsOption.series[0]['data']) {
      echartsOption.series[0]['data'] = performanceList.map(
        (s: CrmStatisticsPerformanceRespVO) => s.currentMonthCount
      )
    }
    if (echartsOption.series && echartsOption.series[1] && echartsOption.series[1]['data']) {
      echartsOption.series[1]['data'] = performanceList.map(
        (s: CrmStatisticsPerformanceRespVO) => s.lastMonthCount
      )
      echartsOption.series[3]['data'] = performanceList.map((s: CrmStatisticsPerformanceRespVO) =>
        s.lastMonthCount !== 0
          ? formatRatioAsPercent(s.currentMonthCount - s.lastMonthCount, s.lastMonthCount)
          : 'NULL'
      )
    }
    if (echartsOption.series && echartsOption.series[2] && echartsOption.series[1]['data']) {
      echartsOption.series[2]['data'] = performanceList.map(
        (s: CrmStatisticsPerformanceRespVO) => s.lastYearCount
      )
      echartsOption.series[4]['data'] = performanceList.map((s: CrmStatisticsPerformanceRespVO) =>
        s.lastYearCount !== 0
          ? formatRatioAsPercent(s.currentMonthCount - s.lastYearCount, s.lastYearCount)
          : 'NULL'
      )
    }

    // 2.2 更新列表数据
    list.value = performanceList
    convertListData()
  } finally {
    loading.value = false
  }
}

const columnsData = reactive<TableColumn[]>([]) // 转置表格：首列为指标，之后每月一列
const tableData = reactive<TableRow[]>([
  { title: '当月回款金额统计（元）' },
  { title: '上月回款金额统计（元）' },
  { title: '去年当月回款金额统计（元）' },
  { title: '环比增长率（%）' },
  { title: '同比增长率（%）' }
])

/** 行列转置统计数据 */
function convertListData() {
  const columnObj = { label: '日期', prop: 'title' }
  columnsData.splice(0, columnsData.length) // 清空数组
  columnsData.push(columnObj)

  list.value.forEach((item, index) => {
    const columnObj = { label: item.time, prop: 'prop' + index }
    columnsData.push(columnObj)
    tableData[0]['prop' + index] = item.currentMonthCount
    tableData[1]['prop' + index] = item.lastMonthCount
    tableData[2]['prop' + index] = item.lastYearCount
    tableData[3]['prop' + index] =
      item.lastMonthCount !== 0
        ? formatRatioAsPercent(item.currentMonthCount - item.lastMonthCount, item.lastMonthCount)
        : 'NULL'
    tableData[4]['prop' + index] =
      item.lastYearCount !== 0
        ? formatRatioAsPercent(item.currentMonthCount - item.lastYearCount, item.lastYearCount)
        : 'NULL'
  })
}

/** 初始化 */
onMounted(async () => {
  await loadData()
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
    <el-table v-loading="loading" :data="tableData">
      <el-table-column
        v-for="item in columnsData"
        :key="item.prop"
        :label="item.label"
        :prop="item.prop"
        align="center"
      >
        <template #default="scope">
          {{ scope.row[item.prop] }}
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>
