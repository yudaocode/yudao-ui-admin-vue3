<!-- 业绩目标完成情况页 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'
import type { FormInstance } from 'element-plus'

import type { CrmStatisticsPerformanceTargetRespVO } from '@/api/crm/statistics/performance-target'
import type { UserSimpleRespVO } from '@/api/system/user'

import { BizTypeEnum } from '@/api/crm/permission'
import { getPerformanceTargetSummary } from '@/api/crm/statistics/performance-target'
import { getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { useUserStore } from '@/store/modules/user'
import { erpPriceInputFormatter, erpPriceTableColumnFormatter } from '@/utils'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'CrmStatisticsPerformanceTarget' })

const queryParams = reactive({
  deptId: useUserStore().getUser.deptId,
  userId: undefined,
  year: String(new Date().getFullYear()),
  bizType: BizTypeEnum.CRM_CONTRACT
})

const bizTypeOptions = [
  { label: '销售目标', value: BizTypeEnum.CRM_CONTRACT },
  { label: '回款目标', value: BizTypeEnum.CRM_RECEIVABLE }
]
const queryFormRef = ref<FormInstance>()
const loading = ref(false)
const list = ref<CrmStatisticsPerformanceTargetRespVO[]>([])
const deptList = ref<Tree[]>([])
const userList = ref<UserSimpleRespVO[]>([])

const userListByDeptId = computed(() =>
  queryParams.deptId
    ? userList.value.filter((user: UserSimpleRespVO) => user.deptId === queryParams.deptId)
    : []
)

const echartsOption = reactive<EChartsOption>({
  grid: {
    left: 20,
    right: 40,
    bottom: 72,
    containLabel: true
  },
  legend: {
    bottom: 8
  },
  tooltip: {
    trigger: 'axis',
    axisPointer: {
      type: 'shadow'
    }
  },
  toolbox: {
    feature: {
      dataZoom: {
        xAxisIndex: false
      },
      brush: {
        type: ['lineX', 'clear']
      },
      saveAsImage: { show: true, name: '业绩目标完成情况' }
    }
  },
  xAxis: {
    type: 'category',
    name: '月份',
    data: []
  },
  yAxis: [
    {
      type: 'value',
      name: '金额（元）'
    },
    {
      type: 'value',
      name: '完成率',
      axisLabel: {
        formatter: '{value}%'
      }
    }
  ],
  series: [
    {
      name: '目标金额（元）',
      type: 'bar',
      data: []
    },
    {
      name: '完成金额（元）',
      type: 'bar',
      data: []
    },
    {
      name: '完成率（%）',
      type: 'line',
      yAxisIndex: 1,
      data: []
    }
  ]
}) as EChartsOption // 柱状图配置：纵向

/** 构建查询参数：年份转为数字 */
function getApiParams() {
  return {
    ...queryParams,
    year: Number(queryParams.year)
  }
}

/** 格式化月份 */
function formatMonth(month: number) {
  return `${queryParams.year}-${String(month).padStart(2, '0')}`
}

/** 加载业绩目标完成情况 */
async function loadData() {
  loading.value = true
  try {
    // 1. 加载统计数据
    const data = await getPerformanceTargetSummary(getApiParams())
    // 2.1 更新列表数据
    list.value = data
    // 2.2 更新 Echarts 数据
    if (echartsOption.xAxis && echartsOption.xAxis['data']) {
      echartsOption.xAxis['data'] = data.map((item: CrmStatisticsPerformanceTargetRespVO) =>
        formatMonth(item.month)
      )
    }
    if (echartsOption.series) {
      echartsOption.series[0]['data'] = data.map(
        (item: CrmStatisticsPerformanceTargetRespVO) => item.targetPrice
      )
      echartsOption.series[1]['data'] = data.map(
        (item: CrmStatisticsPerformanceTargetRespVO) => item.currentPrice
      )
      echartsOption.series[2]['data'] = data.map(
        (item: CrmStatisticsPerformanceTargetRespVO) => item.completionRate
      )
    }
  } finally {
    loading.value = false
  }
}

/** 搜索业绩目标完成情况 */
function handleQuery() {
  loadData()
}

/** 部门变化时重置员工 */
function handleDeptChange() {
  queryParams.userId = undefined
  handleQuery()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 统计合计行 */
function getSummaries({ columns, data }: { columns: any[]; data: any[] }) {
  const targetTotal = data.reduce((sum, item) => sum + Number(item.targetPrice || 0), 0)
  const currentTotal = data.reduce((sum, item) => sum + Number(item.currentPrice || 0), 0)
  const completionRate = targetTotal > 0 ? ((currentTotal / targetTotal) * 100).toFixed(2) : '0.00'
  return columns.map((column, index) => {
    if (index === 0) {
      return '合计'
    }
    if (column.property === 'targetPrice') {
      return erpPriceInputFormatter(targetTotal)
    }
    if (column.property === 'currentPrice') {
      return erpPriceInputFormatter(currentTotal)
    }
    if (column.property === 'completionRate') {
      return `${completionRate}%`
    }
    return ''
  })
}

/** 初始化 */
onMounted(async () => {
  deptList.value = handleTree(await getSimpleDeptList())
  userList.value = await getSimpleUserList()
  await loadData()
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="选择年份" prop="year">
        <el-date-picker
          v-model="queryParams.year"
          class="!w-240px"
          type="year"
          value-format="YYYY"
          @change="handleQuery"
        />
      </el-form-item>
      <el-form-item label="目标类型" prop="bizType">
        <el-select
          v-model="queryParams.bizType"
          class="!w-240px"
          placeholder="目标类型"
          @change="handleQuery"
        >
          <el-option
            v-for="item in bizTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="归属部门" prop="deptId">
        <el-tree-select
          v-model="queryParams.deptId"
          :data="deptList"
          :props="defaultProps"
          check-strictly
          class="!w-240px"
          node-key="id"
          placeholder="请选择归属部门"
          @change="handleDeptChange"
        />
      </el-form-item>
      <el-form-item label="员工" prop="userId">
        <el-select
          v-model="queryParams.userId"
          class="!w-240px"
          clearable
          placeholder="员工"
          @change="handleQuery"
        >
          <el-option
            v-for="user in userListByDeptId"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          查询
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- Echarts图 -->
  <el-card shadow="never">
    <el-skeleton :loading="loading" animated>
      <Echart :height="500" :options="echartsOption" />
    </el-skeleton>
  </el-card>

  <!-- 统计列表 -->
  <el-card shadow="never" class="mt-16px">
    <el-table v-loading="loading" :data="list" show-summary :summary-method="getSummaries">
      <el-table-column label="月份" align="center" prop="month" min-width="120">
        <template #default="{ row }">
          {{ formatMonth(row.month) }}
        </template>
      </el-table-column>
      <el-table-column
        label="目标金额（元）"
        align="right"
        prop="targetPrice"
        min-width="160"
        :formatter="erpPriceTableColumnFormatter"
      />
      <el-table-column
        label="完成金额（元）"
        align="right"
        prop="currentPrice"
        min-width="160"
        :formatter="erpPriceTableColumnFormatter"
      />
      <el-table-column label="完成率" align="right" prop="completionRate" min-width="120">
        <template #default="{ row }"> {{ row.completionRate }}% </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>
