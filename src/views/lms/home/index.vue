<!-- 培训首页 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type { LmsHomeSummaryRespVO } from '@/api/lms/home'

import { getHomeSummary } from '@/api/lms/home'
import { Echart } from '@/components/echart'
import { formatDateTime, formatSeconds } from '@/utils/date'

defineOptions({ name: 'LmsHome' })

const loading = ref(true)
const summary = ref<LmsHomeSummaryRespVO>()

const kpiList = computed(() => {
  const data = summary.value
  if (!data) {
    return []
  }
  return [
    {
      title: '已发布课程',
      value: data.publishedCourseCount,
      tip: '当前处于发布状态的课程'
    },
    {
      title: '进行中计划',
      value: data.runningPlanCount,
      tip: '已发布且未结束的计划'
    },
    {
      title: '计划结业率',
      value: data.planFinishRate == null ? '' : `${data.planFinishRate}%`,
      tip: '进行中与已结束的计划'
    },
    {
      title: '年度学习时长',
      value: `${(data.effectiveDuration / 3600).toFixed(1)} 小时`,
      tip: '按有效观看时长累计'
    }
  ]
})
const trendOptions = computed<EChartsOption>(() => ({
  tooltip: { trigger: 'axis' },
  legend: { top: 0, data: ['完课人次', '新增选课'] },
  grid: { left: 40, right: 20, top: 40, bottom: 30 },
  xAxis: { type: 'category', data: summary.value?.trends.map((item) => item.date) ?? [] },
  yAxis: { type: 'value', minInterval: 1 },
  series: [
    {
      name: '完课人次',
      type: 'line',
      smooth: true,
      data: summary.value?.trends.map((item) => item.finishCount) ?? []
    },
    {
      name: '新增选课',
      type: 'line',
      smooth: true,
      data: summary.value?.trends.map((item) => item.enrollCount) ?? []
    }
  ]
}))

/** 加载首页汇总 */
async function getSummary() {
  loading.value = true
  try {
    summary.value = await getHomeSummary()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getSummary)
</script>

<template>
  <div v-loading="loading">
    <ContentWrap>
      <div class="mb-16px text-[var(--el-text-color-secondary)]">
        统计时间：{{ formatDateTime(summary?.statTime) }}
      </div>
      <ElRow :gutter="16" data-testid="lms-home-kpi">
        <ElCol v-for="item in kpiList" :key="item.title" :md="6" :sm="12" :xs="12">
          <div class="mb-16px rounded-4px bg-[var(--el-fill-color-light)] p-16px">
            <div class="text-13px text-[var(--el-text-color-secondary)]">{{ item.title }}</div>
            <div class="my-6px text-24px font-bold">{{ item.value }}</div>
            <div class="text-12px text-[var(--el-text-color-secondary)]">{{ item.tip }}</div>
          </div>
        </ElCol>
      </ElRow>
    </ContentWrap>
    <ContentWrap data-testid="lms-home-trend" title="近 30 天学习趋势">
      <Echart :height="300" :options="trendOptions" />
    </ContentWrap>
    <ElRow :gutter="16">
      <ElCol :md="12" :xs="24">
        <ContentWrap data-testid="lms-home-dept-rank" title="部门完课率排行">
          <ElTable :data="summary?.deptRanks ?? []">
            <ElTableColumn align="center" label="排名" type="index" width="60" />
            <ElTableColumn label="部门" min-width="140" prop="deptName" show-overflow-tooltip />
            <ElTableColumn align="center" label="完课 / 选课" width="110">
              <template #default="{ row }">{{ row.finishCount }} / {{ row.totalCount }}</template>
            </ElTableColumn>
            <ElTableColumn label="完课率" min-width="160">
              <template #default="{ row }"><ElProgress :percentage="row.finishRate" /></template>
            </ElTableColumn>
          </ElTable>
        </ContentWrap>
      </ElCol>
      <ElCol :md="12" :xs="24">
        <ContentWrap data-testid="lms-home-hot-courses" title="热门课程">
          <ElTable :data="summary?.hotCourses ?? []">
            <ElTableColumn align="center" label="排名" type="index" width="60" />
            <ElTableColumn label="课程" min-width="160" prop="courseName" show-overflow-tooltip />
            <ElTableColumn align="center" label="选课人次" prop="enrollCount" width="90" />
            <ElTableColumn label="完课率" min-width="160">
              <template #default="{ row }"><ElProgress :percentage="row.finishRate" /></template>
            </ElTableColumn>
          </ElTable>
        </ContentWrap>
      </ElCol>
    </ElRow>
    <ContentWrap data-testid="lms-home-top-learners" title="学员有效学习时长 Top10">
      <ElTable :data="summary?.topLearners ?? []">
        <ElTableColumn align="center" label="排名" type="index" width="60" />
        <ElTableColumn label="学员" min-width="120" prop="nickname" show-overflow-tooltip />
        <ElTableColumn label="部门" min-width="140" prop="deptName" show-overflow-tooltip />
        <ElTableColumn align="center" label="累计有效时长" min-width="120">
          <template #default="{ row }">{{ formatSeconds(row.effectiveDuration) }}</template>
        </ElTableColumn>
        <ElTableColumn align="center" label="完课 / 选课" width="110">
          <template #default="{ row }">
            {{ row.finishedCourseCount }} / {{ row.totalCourseCount }}
          </template>
        </ElTableColumn>
      </ElTable>
    </ContentWrap>
  </div>
</template>
