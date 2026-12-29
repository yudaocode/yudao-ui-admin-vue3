<!-- 问卷首页回收趋势 -->
<script lang="ts" setup>
import type { SurveyHomeTrendRespVO } from '@/api/survey/home'

import { getSurveyHomeTrend } from '@/api/survey/home'
import { Echart } from '@/components/echart'
import { buildTrendOption } from '@/views/survey/utils'

import SurveyHomePanel from './panel.vue'

defineOptions({ name: 'SurveyHomeTrend' })

const loading = ref(false)
const failed = ref(false)
const days = ref(7)
const list = ref<SurveyHomeTrendRespVO[]>([])
const chartOptions = computed(() =>
  buildTrendOption(
    list.value.map((item) => item.date),
    list.value.map((item) => item.count)
  )
)

/** 加载回收趋势 */
async function loadTrend() {
  loading.value = true
  failed.value = false
  try {
    list.value = await getSurveyHomeTrend(days.value)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadTrend)

let activated = false // 首次激活紧跟挂载，不重复加载
/** 从其它页面返回时刷新 */
onActivated(async () => {
  if (activated) {
    await loadTrend()
  }
  activated = true
})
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
