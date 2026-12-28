<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type {
  CrmStatisticsBusinessSummaryByStatusRespVO,
  CrmStatisticsFunnelReqVO
} from '@/api/crm/statistics/funnel'

import { getBusinessSummaryByStatus } from '@/api/crm/statistics/funnel'
import { formatYuan, yuanFormatter } from '@/utils'

defineOptions({ name: 'FunnelBusiness' })

const props = defineProps<{ queryParams: CrmStatisticsFunnelReqVO }>()

const active = ref(true) // 是否为阶段视角
const loading = ref(false)
const list = ref<CrmStatisticsBusinessSummaryByStatusRespVO[]>([])

const echartsOption = reactive<EChartsOption>({
  title: {
    text: '销售漏斗'
  },
  tooltip: {
    trigger: 'item',
    formatter: (params: any) => {
      const data = params.data || {}
      return [
        data.statusName || params.name,
        `商机数：${data.businessCount || 0} 个`,
        `商机金额：${formatYuan(data.totalPrice || 0)} 元`,
        `赢单率：${data.statusPercent || 0}%`
      ].join('<br/>')
    }
  },
  toolbox: {
    feature: {
      dataView: { readOnly: false },
      restore: {},
      saveAsImage: {}
    }
  },
  legend: {
    data: []
  },
  series: [
    {
      name: '销售漏斗',
      type: 'funnel',
      left: '10%',
      top: 60,
      bottom: 60,
      width: '80%',
      min: 0,
      max: 100,
      minSize: '0%',
      maxSize: '100%',
      sort: 'none',
      gap: 2,
      label: {
        show: true,
        position: 'inside'
      },
      labelLine: {
        length: 10,
        lineStyle: {
          width: 1,
          type: 'solid'
        }
      },
      itemStyle: {
        borderColor: '#fff',
        borderWidth: 1
      },
      emphasis: {
        label: {
          fontSize: 20
        }
      },
      data: []
    }
  ]
}) as EChartsOption // 销售漏斗

/** 切换漏斗视角：阶段数量或金额 */
async function handleActive(val: boolean) {
  active.value = val
  fillChart(list.value)
}

/** 填充漏斗图 */
function fillChart(data: CrmStatisticsBusinessSummaryByStatusRespVO[]) {
  if (!echartsOption.series || !echartsOption.series[0]) {
    return
  }
  const chartData = data.map((item) => ({
    value: active.value ? Number(item.businessCount || 0) : Number(item.totalPrice || 0),
    name: `${item.statusName}-${item.businessCount || 0}个`,
    statusName: item.statusName,
    statusPercent: item.statusPercent,
    businessCount: item.businessCount,
    totalPrice: item.totalPrice
  }))
  const maxValue = Math.max(...chartData.map((item) => Number(item.value || 0)), 1)
  echartsOption.legend = { data: chartData.map((item) => item.name) }
  echartsOption.series[0]['max'] = maxValue
  echartsOption.series[0]['data'] = chartData
}

/** 加载统计数据 */
async function loadData() {
  loading.value = true
  try {
    list.value = await getBusinessSummaryByStatus(props.queryParams)
    fillChart(list.value)
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadData)

defineExpose({ loadData })
</script>

<template>
  <!-- Echarts图 -->
  <ElCard shadow="never">
    <ElRow>
      <ElCol :span="24">
        <ElButtonGroup class="mb-10px">
          <ElButton :type="active ? 'primary' : 'default'" @click="handleActive(true)">
            阶段视角
          </ElButton>
          <ElButton :type="!active ? 'primary' : 'default'" @click="handleActive(false)">
            金额视角
          </ElButton>
        </ElButtonGroup>
        <ElSkeleton :loading="loading" animated>
          <Echart :height="500" :options="echartsOption" />
        </ElSkeleton>
      </ElCol>
    </ElRow>
  </ElCard>

  <!-- 统计列表 -->
  <ElCard class="mt-16px" shadow="never">
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn align="center" label="序号" type="index" width="80" />
      <ElTableColumn align="center" label="阶段" prop="statusName" min-width="160" />
      <ElTableColumn align="center" label="赢单率" prop="statusPercent" min-width="120">
        <template #default="{ row }">{{ row.statusPercent || 0 }}%</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="商机数" min-width="200" prop="businessCount" />
      <ElTableColumn
        align="right"
        label="商机总金额(元)"
        min-width="200"
        prop="totalPrice"
        :formatter="yuanFormatter"
      />
    </ElTable>
  </ElCard>
</template>
