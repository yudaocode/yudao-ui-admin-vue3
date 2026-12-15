<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type { MemberTerminalStatisticsRespVO } from '@/api/mall/statistics/member'
import type { DictDataType } from '@/utils/dict'

import { getMemberTerminalStatisticsList } from '@/api/mall/statistics/member'
import { CardTitle } from '@/components/card'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

/** 会员终端卡片 */
defineOptions({ name: 'MemberTerminalCard' })

const loading = ref(true)

const terminalChartOptions = reactive<EChartsOption>({
  tooltip: {
    trigger: 'item',
    confine: true,
    formatter: '{a} <br/>{b} : {c} ({d}%)'
  },
  legend: {
    orient: 'vertical',
    left: 'right'
  },
  series: [
    {
      name: '会员终端',
      type: 'pie',
      label: {
        show: false
      },
      labelLine: {
        show: false
      },
      data: []
    }
  ]
}) as EChartsOption

/** 按照终端，加载会员统计列表 */
async function loadMemberTerminalStatisticsList() {
  loading.value = true
  try {
    const list = await getMemberTerminalStatisticsList()
    const dictDataList = getIntDictOptions(DICT_TYPE.TERMINAL)
    terminalChartOptions.series![0].data = dictDataList.map((dictData: DictDataType) => {
      const userCount = list.find(
        (item: MemberTerminalStatisticsRespVO) => item.terminal === dictData.value
      )?.userCount
      return {
        name: dictData.label,
        value: userCount || 0
      }
    })
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  loadMemberTerminalStatisticsList()
})
</script>

<template>
  <el-card shadow="never" v-loading="loading">
    <template #header>
      <CardTitle title="会员终端" />
    </template>
    <Echart :height="300" :options="terminalChartOptions" />
  </el-card>
</template>
