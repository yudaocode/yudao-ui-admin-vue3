<!-- 数据：测评 -->
<script lang="ts" setup>
import type { MetricItem } from '../utils'
import type { SurveyStatisticsEvaluationRespVO } from '@/api/survey/statistics'

import { getSurveyStatisticsEvaluation } from '@/api/survey/statistics'
import {
  buildDimensionOption,
  buildDistributionOption,
  buildHistogramOption,
  canWriteSurvey,
  formatRate,
  formatScoreRate,
  formatStatNumber
} from '@/views/survey/utils'

import { useDataContext } from '../use-data-context'
import DataMetricCards from './metric-cards.vue'
import DataStatChart from './stat-chart.vue'

defineOptions({ name: 'SurveyDataEvaluation' })

const router = useRouter()
const { evaluationEnabled, survey, surveyId } = useDataContext()

const loading = ref(false)
const failed = ref(false)
const data = ref<SurveyStatisticsEvaluationRespVO>()

const metrics = computed<MetricItem[]>(() => {
  const value = data.value
  if (!value) {
    return []
  }
  return [
    { label: '参评人数', value: String(value.count) },
    { label: '平均分', value: formatStatNumber(value.avg) },
    { label: '中位数', value: formatStatNumber(value.median) },
    { label: '最高分', value: formatStatNumber(value.max) },
    { label: '最低分', value: formatStatNumber(value.min) },
    {
      label: '理论分值',
      value: [value.theoryMin, value.theoryMax].map(formatStatNumber).filter(Boolean).join(' ~ '),
      tip: '按计分题的选项分值计算出的最低与最高分'
    }
  ]
})
const histogramOption = computed(() => buildHistogramOption(data.value?.histograms ?? []))
const levelOption = computed(() =>
  buildDistributionOption(
    (data.value?.levels ?? []).map((item) => ({
      name: item.name,
      count: item.count,
      rate: item.rate
    })),
    'column'
  )
)
const dimensionOption = computed(() => {
  const dimensions = data.value?.dimensions ?? []
  return buildDimensionOption(
    dimensions.map((item) => item.name),
    [{ name: '平均得分率', values: dimensions.map((item) => item.avgRate) }]
  )
})

/** 查询 */
async function getData() {
  loading.value = true
  failed.value = false
  try {
    data.value = await getSurveyStatisticsEvaluation({ surveyId: surveyId.value })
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
  <div v-loading="loading" class="min-h-240px p-16px">
    <ElResult v-if="failed" icon="error" title="测评统计加载失败">
      <template #extra><ElButton @click="getData">重试</ElButton></template>
    </ElResult>
    <template v-else-if="data">
      <ElEmpty
        v-if="data.count === 0 && !evaluationEnabled"
        description="当前问卷没有启用测评。启用计分并重新发布后，可以查看得分、等级与维度得分率"
      >
        <ElButton
          v-if="canWriteSurvey(survey.permissionLevel)"
          type="primary"
          @click="router.replace({ query: { id: survey.id, tab: 'setting', view: 'evaluation' } })"
        >
          去设置测评
        </ElButton>
      </ElEmpty>
      <ElEmpty v-else-if="data.count === 0" description="还没有带测评结果的答卷" />
      <div v-else class="flex flex-col gap-16px">
        <DataMetricCards :items="metrics" />
        <div class="grid grid-cols-2 gap-16px">
          <section class="data-panel">
            <h3>得分分布</h3>
            <DataStatChart
              :option="histogramOption"
              :height="280"
              :file-name="`${survey.title}-得分分布`"
            />
          </section>
          <section class="data-panel">
            <h3>等级分布</h3>
            <DataStatChart
              v-if="data.levels.length"
              :option="levelOption"
              :height="280"
              :file-name="`${survey.title}-等级分布`"
            />
            <ElEmpty v-else :image-size="80" description="没有设置总分等级" />
          </section>
        </div>

        <!-- 维度 -->
        <section class="data-panel">
          <h3>维度得分率</h3>
          <ElEmpty v-if="!data.dimensions.length" :image-size="80" description="没有设置测评维度" />
          <div v-else class="grid grid-cols-2 gap-16px">
            <DataStatChart
              class="min-w-0"
              :option="dimensionOption"
              :height="380"
              :file-name="`${survey.title}-维度得分率`"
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
