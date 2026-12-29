<!-- 问卷首页统计卡片 -->
<script lang="ts" setup>
// TODO @AI：按照风格，是不是前缀都要去掉噢；
import type { SurveyHomeSummaryRespVO } from '@/api/survey/home'

import { getSurveyHomeSummary } from '@/api/survey/home'

import { useHomeLoad } from './use-home-load'

defineOptions({ name: 'SurveyHomeSummary' })

const summary = ref<SurveyHomeSummaryRespVO>()
const {
  loading,
  failed,
  load: loadSummary
} = useHomeLoad(getSurveyHomeSummary, (data) => {
  summary.value = data
})
const cards = computed(() => [
  { label: '我的问卷', value: summary.value?.surveyCount, icon: 'ep:document', color: '#2563eb' },
  {
    label: '收集中',
    value: summary.value?.collectingCount,
    icon: 'ep:promotion',
    color: '#16a34a'
  },
  {
    label: '累计有效答卷',
    value: summary.value?.answerCount,
    icon: 'ep:files',
    color: '#d97706'
  },
  {
    label: '今日新增',
    value: summary.value?.todayAnswerCount,
    icon: 'ep:trend-charts',
    color: '#dc2626'
  }
])
</script>

<template>
  <div v-loading="loading" class="grid grid-cols-2 gap-16px lg:grid-cols-4">
    <ElCard v-for="card in cards" :key="card.label" shadow="never">
      <div class="flex items-center gap-14px">
        <Icon :icon="card.icon" :size="28" :color="card.color" />
        <div class="min-w-0">
          <div class="text-13px text-[var(--el-text-color-secondary)]">{{ card.label }}</div>
          <ElButton v-if="failed" class="mt-4px" link type="primary" @click="loadSummary">
            重试
          </ElButton>
          <div v-else class="mt-2px text-24px font-600 leading-32px tabular-nums">
            {{ card.value }}
          </div>
        </div>
      </div>
    </ElCard>
  </div>
</template>
