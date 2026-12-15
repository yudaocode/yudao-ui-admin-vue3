<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type {
  CrmStatisticCustomerAreaRespVO,
  CrmStatisticsPortraitReqVO
} from '@/api/crm/statistics/portrait'

import { getCustomerArea } from '@/api/crm/statistics/portrait'
import china from '@/assets/map/json/china.json'
import echarts from '@/plugins/echarts'
import { stripAreaSuffix } from '@/utils'

defineOptions({ name: 'PortraitCustomerArea' })

const props = defineProps<{ queryParams: CrmStatisticsPortraitReqVO }>()

// 注册地图
echarts?.registerMap('china', china as any)

const loading = ref(false)
const areaStatisticsList = ref<CrmStatisticCustomerAreaRespVO[]>([])

const echartsOption = reactive<EChartsOption>({
  title: {
    text: '全部客户',
    left: 'center'
  },
  tooltip: {
    trigger: 'item',
    showDelay: 0,
    transitionDuration: 0.2
  },
  visualMap: {
    text: ['高', '低'],
    realtime: false,
    calculable: true,
    top: 'middle',
    inRange: {
      color: ['#fff', '#3b82f6']
    }
  },
  series: [
    {
      name: '客户地域分布',
      type: 'map',
      map: 'china',
      roam: false,
      selectedMode: false,
      data: []
    }
  ]
}) as EChartsOption // 地图配置（全部客户）

const echartsOption2 = reactive<EChartsOption>({
  title: {
    text: '成交客户',
    left: 'center'
  },
  tooltip: {
    trigger: 'item',
    showDelay: 0,
    transitionDuration: 0.2
  },
  visualMap: {
    text: ['高', '低'],
    realtime: false,
    calculable: true,
    top: 'middle',
    inRange: {
      color: ['#fff', '#3b82f6']
    }
  },
  series: [
    {
      name: '客户地域分布',
      type: 'map',
      map: 'china',
      roam: false,
      selectedMode: false,
      data: []
    }
  ]
}) as EChartsOption // 地图配置（成交客户）

/** 加载统计数据 */
async function loadData() {
  // 1. 加载统计数据
  loading.value = true
  try {
    const areaList = await getCustomerArea(props.queryParams)
    areaStatisticsList.value = areaList.map((item: CrmStatisticCustomerAreaRespVO) => {
      return {
        ...item,
        areaName: stripAreaSuffix(item.areaName)
      }
    })
    buildLeftMap()
    buildRightMap()
  } finally {
    loading.value = false
  }
}

/** 填充全部客户地图 */
function buildLeftMap() {
  let min = 0
  let max = 0
  echartsOption.series![0].data = areaStatisticsList.value.map((item) => {
    min = Math.min(min, item.customerCount || 0)
    max = Math.max(max, item.customerCount || 0)
    return { ...item, name: item.areaName, value: item.customerCount || 0 }
  })
  echartsOption.visualMap!['min'] = min
  echartsOption.visualMap!['max'] = max
}

/** 填充成交客户地图 */
function buildRightMap() {
  let min = 0
  let max = 0
  echartsOption2.series![0].data = areaStatisticsList.value.map((item) => {
    min = Math.min(min, item.dealCount || 0)
    max = Math.max(max, item.dealCount || 0)
    return { ...item, name: item.areaName, value: item.dealCount || 0 }
  })
  echartsOption2.visualMap!['min'] = min
  echartsOption2.visualMap!['max'] = max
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
</template>
