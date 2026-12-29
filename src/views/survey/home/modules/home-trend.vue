<!-- 问卷首页回收趋势 -->
<script lang="ts" setup>
// TODO @AI：按照风格，是不是前缀都要去掉噢；
import type { SurveyHomeTrendRespVO } from '@/api/survey/home'

import { getSurveyHomeTrend } from '@/api/survey/home'
import { Echart } from '@/components/echart'
import { buildTrendOption } from '@/views/survey/utils'

import SurveyHomePanel from './home-panel.vue'
import { useHomeLoad } from './use-home-load'

defineOptions({ name: 'SurveyHomeTrend' })

const days = ref(7)
const list = ref<SurveyHomeTrendRespVO[]>([])
const {
  loading,
  failed,
  load: loadTrend
} = useHomeLoad(
  () => getSurveyHomeTrend(days.value),
  (data) => {
    list.value = data
  }
)
const chartOptions = computed(() =>
  buildTrendOption(
    list.value.map((item) => item.date),
    list.value.map((item) => item.count)
  )
)
</script>

<template>
  <SurveyHomePanel title="回收趋势" :loading="loading" :failed="failed" @retry="loadTrend">
    <template #extra>
      <ElRadioGroup v-model="days" size="small" @change="loadTrend">
        <ElRadioButton :value="7">近 7 天</ElRadioButton>
        <ElRadioButton :value="30">近 30 天</ElRadioButton>
      </ElRadioGroup>
    </template>
    <Echart :options="chartOptions" :height="280" />
  </SurveyHomePanel>
</template>
