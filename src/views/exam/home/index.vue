<!-- 考试首页 -->
<script lang="ts" setup>
import type { ExamHomeRespVO } from '@/api/exam/home'

import { getHomeSummary } from '@/api/exam/home'

import HotCard from './modules/hot-card.vue'
import OverviewCard from './modules/overview-card.vue'
import ShortcutCard from './modules/shortcut-card.vue'
import TodoCard from './modules/todo-card.vue'
import TrendChart from './modules/trend-chart.vue'

defineOptions({ name: 'ExamHome' })

const loading = ref(true) // 加载中
const failed = ref(false) // 是否加载失败
const home = ref<ExamHomeRespVO>()

/** 查询首页数据 */
async function getData() {
  loading.value = true
  failed.value = false
  try {
    home.value = await getHomeSummary()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getData)
</script>

<template>
  <ContentWrap v-if="failed">
    <ElResult icon="warning" title="首页加载失败">
      <template #extra><ElButton @click="getData">重 试</ElButton></template>
    </ElResult>
  </ContentWrap>
  <div v-else v-loading="loading">
    <OverviewCard :home="home" :loading="loading" @refresh="getData" />
    <ShortcutCard />
    <TrendChart v-if="home?.trends" :trends="home.trends" />
    <TodoCard :marking-exams="home?.markingExams ?? []" :ongoing-exams="home?.ongoingExams" />
    <HotCard
      v-if="home?.hotExams && home.hotBanks"
      :hot-banks="home.hotBanks"
      :hot-exams="home.hotExams"
    />
  </div>
</template>
