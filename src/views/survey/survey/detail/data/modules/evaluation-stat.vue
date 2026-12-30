<!-- 测评统计内容：指标、得分分布、等级与维度，不依赖数据页签的共享状态 -->
<script lang="ts" setup>
import type { MetricItem } from '../utils'
import type { SurveyStatisticsEvaluationRespVO } from '@/api/survey/statistics'

import {
  buildDimensionOption,
  buildDistributionOption,
  buildHistogramOption,
  formatRate,
  formatScoreRate,
  formatStatNumber
} from '@/views/survey/utils'

import DataMetricCards from './metric-cards.vue'
import DataStatChart from './stat-chart.vue'

defineOptions({ name: 'SurveyDataEvaluationStat' })
const props = defineProps<{
  data: SurveyStatisticsEvaluationRespVO // 测评统计
  title: string // 问卷标题，用于导出图片的文件名
}>()

const metrics = computed<MetricItem[]>(() => {
  const { avg, count, max, median, min, theoryMax, theoryMin } = props.data
  return [
    { label: '参评人数', value: String(count) },
    { label: '平均分', value: formatStatNumber(avg) },
    { label: '中位数', value: formatStatNumber(median) },
    { label: '最高分', value: formatStatNumber(max) },
    { label: '最低分', value: formatStatNumber(min) },
    {
      label: '理论分值',
      value: [theoryMin, theoryMax].map(formatStatNumber).filter(Boolean).join(' ~ '),
      tip: '按计分题的选项分值计算出的最低与最高分'
    }
  ]
})
const histogramOption = computed(() => buildHistogramOption(props.data.histograms))
const levelOption = computed(() =>
  buildDistributionOption(
    props.data.levels.map((item) => ({
      name: item.name,
      count: item.count,
      rate: item.rate
    })),
    'column'
  )
)
const dimensionOption = computed(() => {
  const { dimensions } = props.data
  return buildDimensionOption(
    dimensions.map((item) => item.name),
    [{ name: '平均得分率', values: dimensions.map((item) => item.avgRate) }]
  )
})
</script>

<template>
  <div class="flex flex-col gap-16px">
    <DataMetricCards :items="metrics" />
    <div class="grid grid-cols-1 gap-16px md:grid-cols-2">
      <section class="data-panel">
        <h3>得分分布</h3>
        <DataStatChart :option="histogramOption" :height="280" :file-name="`${title}-得分分布`" />
      </section>
      <section class="data-panel">
        <h3>等级分布</h3>
        <DataStatChart
          v-if="data.levels.length"
          :option="levelOption"
          :height="280"
          :file-name="`${title}-等级分布`"
        />
        <ElEmpty v-else :image-size="80" description="没有设置总分等级" />
      </section>
    </div>

    <!-- 维度 -->
    <section class="data-panel">
      <h3>维度得分率</h3>
      <ElEmpty v-if="!data.dimensions.length" :image-size="80" description="没有设置测评维度" />
      <div v-else class="grid grid-cols-1 gap-16px md:grid-cols-2">
        <DataStatChart
          class="min-w-0"
          :option="dimensionOption"
          :height="380"
          :file-name="`${title}-维度得分率`"
        />
        <ElTable :data="data.dimensions" size="small" class="min-w-0 self-start">
          <ElTableColumn label="维度" prop="name" min-width="140" show-overflow-tooltip />
          <ElTableColumn label="平均得分" width="110">
            <template #default="{ row }">{{ formatStatNumber(row.avgScore) }}</template>
          </ElTableColumn>
          <ElTableColumn label="平均得分率" width="110">
            <template #default="{ row }">{{ formatScoreRate(row.avgRate) }}</template>
          </ElTableColumn>
        </ElTable>
      </div>
    </section>

    <!-- 等级明细 -->
    <section v-if="data.levels.length" class="data-panel">
      <h3>等级明细</h3>
      <ElTable :data="data.levels" size="small">
        <ElTableColumn label="等级" prop="name" min-width="160" />
        <ElTableColumn label="人数" prop="count" width="120" />
        <ElTableColumn label="占比" width="120">
          <template #default="{ row }">{{ formatRate(row.rate) }}</template>
        </ElTableColumn>
      </ElTable>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.data-panel {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;

  h3 {
    margin-bottom: 12px;
    font-size: 15px;
    font-weight: 600;
  }
}
</style>
