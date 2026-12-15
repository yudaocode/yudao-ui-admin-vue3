<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type {
  CrmStatisticCustomerSourceRespVO,
  CrmStatisticsPortraitReqVO
} from '@/api/crm/statistics/portrait'

import { getCustomerSource } from '@/api/crm/statistics/portrait'
import { formatRatioAsPercent, getSumValue, isEmpty } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'

defineOptions({ name: 'PortraitCustomerSource' })

const props = defineProps<{ queryParams: CrmStatisticsPortraitReqVO }>()

const loading = ref(false)
const list = ref<CrmStatisticCustomerSourceRespVO[]>([])

const echartsOption = reactive<EChartsOption>({
  title: {
    text: '全部客户',
    left: 'center'
  },
  tooltip: {
    trigger: 'item'
  },
  legend: {
    orient: 'vertical',
    left: 'left'
  },
  toolbox: {
    feature: {
      saveAsImage: { show: true, name: '全部客户' } // 保存为图片
    }
  },
  series: [
    {
      name: '全部客户',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: '#fff',
        borderWidth: 2
      },
      label: {
        show: false,
        position: 'center'
      },
      emphasis: {
        label: {
          show: true,
          fontSize: 40,
          fontWeight: 'bold'
        }
      },
      labelLine: {
        show: false
      },
      data: []
    }
  ]
}) as EChartsOption // 饼图配置（全部客户）

const echartsOption2 = reactive<EChartsOption>({
  title: {
    text: '成交客户',
    left: 'center'
  },
  tooltip: {
    trigger: 'item'
  },
  legend: {
    orient: 'vertical',
    left: 'left'
  },
  toolbox: {
    feature: {
      saveAsImage: { show: true, name: '成交客户' } // 保存为图片
    }
  },
  series: [
    {
      name: '成交客户',
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: '#fff',
        borderWidth: 2
      },
      label: {
        show: false,
        position: 'center'
      },
      emphasis: {
        label: {
          show: true,
          fontSize: 40,
          fontWeight: 'bold'
        }
      },
      labelLine: {
        show: false
      },
      data: []
    }
  ]
}) as EChartsOption // 饼图配置（成交客户）

/** 加载统计数据 */
async function loadData() {
  // 1. 加载统计数据
  loading.value = true
  try {
    const sourceList = await getCustomerSource(props.queryParams)
    // 2.1 更新 Echarts 数据
    if (echartsOption.series && echartsOption.series[0] && echartsOption.series[0]['data']) {
      echartsOption.series[0]['data'] = sourceList.map((r: CrmStatisticCustomerSourceRespVO) => {
        return {
          name: getDictLabel(DICT_TYPE.CRM_CUSTOMER_SOURCE, r.source),
          value: r.customerCount
        }
      })
    }
    // 2.2 更新 Echarts2 数据
    if (echartsOption2.series && echartsOption2.series[0] && echartsOption2.series[0]['data']) {
      echartsOption2.series[0]['data'] = sourceList.map((r: CrmStatisticCustomerSourceRespVO) => {
        return {
          name: getDictLabel(DICT_TYPE.CRM_CUSTOMER_SOURCE, r.source),
          value: r.dealCount
        }
      })
    }
    // 3. 计算比例
    calculateProportion(sourceList)
    list.value = sourceList
  } finally {
    loading.value = false
  }
}

/** 计算比例 */
function calculateProportion(sourceList: CrmStatisticCustomerSourceRespVO[]) {
  if (isEmpty(sourceList)) {
    return
  }
  // 这里类型丢失了所以重新搞个变量
  const list = sourceList as unknown as (CrmStatisticCustomerSourceRespVO & {
    sourcePortion?: number | string
    dealPortion?: number | string
  })[]
  const sumCustomerCount = getSumValue(list.map((item) => item.customerCount))
  const sumDealCount = getSumValue(list.map((item) => item.dealCount))
  list.forEach((item) => {
    item.sourcePortion =
      item.customerCount === 0 ? 0 : formatRatioAsPercent(item.customerCount, sumCustomerCount)
    item.dealPortion = item.dealCount === 0 ? 0 : formatRatioAsPercent(item.dealCount, sumDealCount)
  })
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
    <el-row :gutter="20">
      <el-col :span="12">
        <el-skeleton :loading="loading" animated>
          <Echart :height="500" :options="echartsOption" />
        </el-skeleton>
      </el-col>
      <el-col :span="12">
        <el-skeleton :loading="loading" animated>
          <Echart :height="500" :options="echartsOption2" />
        </el-skeleton>
      </el-col>
    </el-row>
  </el-card>

  <!-- 统计列表 -->
  <el-card class="mt-16px" shadow="never">
    <el-table v-loading="loading" :data="list">
      <el-table-column align="center" label="序号" type="index" width="80" />
      <el-table-column align="center" label="客户来源" prop="source" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.CRM_CUSTOMER_SOURCE" :value="scope.row.source" />
        </template>
      </el-table-column>
      <el-table-column align="center" label="客户个数" min-width="200" prop="customerCount" />
      <el-table-column align="center" label="成交个数" min-width="200" prop="dealCount" />
      <el-table-column align="center" label="来源占比(%)" min-width="200" prop="sourcePortion" />
      <el-table-column align="center" label="成交占比(%)" min-width="200" prop="dealPortion" />
    </el-table>
  </el-card>
</template>
