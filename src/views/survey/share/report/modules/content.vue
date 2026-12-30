<!-- 统计报表内容：概览、趋势、测评与分题统计 -->
<script lang="ts" setup>
import type { SurveyShareReportDataRespVO } from '@/api/survey/share/report'
import type { MetricItem } from '@/views/survey/survey/detail/data/utils'

import { toPlainText } from '@/utils'
import { formatDate } from '@/utils/date'
import { SurveyPrint } from '@/views/survey/components/print'
import DataEvaluationStat from '@/views/survey/survey/detail/data/modules/evaluation-stat.vue'
import DataMetricCards from '@/views/survey/survey/detail/data/modules/metric-cards.vue'
import DataStatCard from '@/views/survey/survey/detail/data/modules/stat-card.vue'
import DataStatChart from '@/views/survey/survey/detail/data/modules/stat-chart.vue'
import { buildTrendOption, formatAnswerDuration, formatRate } from '@/views/survey/utils'

defineOptions({ name: 'SurveyShareReportContent' })

const props = defineProps<{
  data: SurveyShareReportDataRespVO // 统计数据
  loading?: boolean // 是否刷新中
}>()

const emit = defineEmits<{
  refresh: []
}>()

const TREND_TITLE = '近 30 天回收趋势'

const printLoading = ref(false)
const printRef = ref<InstanceType<typeof SurveyPrint>>()

const description = computed(() => toPlainText(props.data.description))
const metrics = computed<MetricItem[]>(() => {
  const { answerCount, avgDuration, recoveryRate, todayCount, viewCount } = props.data.overview
  return [
    { label: '有效答卷', value: String(answerCount) },
    { label: '今日新增', value: String(todayCount) },
    { label: '浏览量', value: String(viewCount) },
    { label: '回收率', value: formatRate(recoveryRate) || '-' },
    { label: '平均用时', value: formatAnswerDuration(avgDuration) || '-' }
  ]
})
const trend = computed(() =>
  props.data.trend.map((item) => ({ name: formatDate(item.time), count: item.count }))
)
const trendOption = computed(() =>
  buildTrendOption(
    trend.value.map((item) => item.name),
    trend.value.map((item) => item.count)
  )
)
const evaluation = computed(() =>
  props.data.evaluation?.count ? props.data.evaluation : undefined
) // 没有测评结果时不展示

/** 打印统计报告 */
async function handlePrint() {
  printLoading.value = true
  try {
    await printRef.value?.printStatistic({
      title: props.data.title,
      overview: props.data.overview,
      trendTitle: TREND_TITLE,
      trend: trend.value,
      questions: props.data.questions,
      evaluation: evaluation.value
    })
  } finally {
    printLoading.value = false
  }
}
</script>

<template>
  <div class="report-page">
    <!-- 标题 -->
    <header class="report-card">
      <div class="flex flex-wrap items-start gap-12px">
        <h1 class="m-0 min-w-0 flex-1 basis-240px break-words text-22px font-600">
          {{ data.title }}
        </h1>
        <div class="flex-none">
          <ElButton :loading="loading" @click="emit('refresh')">刷新</ElButton>
          <ElButton :loading="printLoading" :disabled="loading" @click="handlePrint">
            打印
          </ElButton>
        </div>
      </div>
      <p
        v-if="description"
        class="mb-0 mt-8px whitespace-pre-wrap break-words text-[var(--survey-text-secondary)]"
      >
        {{ description }}
      </p>
      <div class="mt-12px flex flex-wrap items-center gap-8px text-13px">
        <span>共 {{ data.answerCount }} 份有效答卷</span>
        <ElTag v-if="data.anonymous" type="success" size="small">
          聚合统计，已保护填答人隐私
        </ElTag>
      </div>
    </header>

    <!-- 概览与趋势 -->
    <section class="report-card">
      <h2>回收概览</h2>
      <DataMetricCards :items="metrics" />
    </section>
    <section class="report-card">
      <h2>{{ TREND_TITLE }}</h2>
      <DataStatChart :option="trendOption" :height="280" :file-name="`${data.title}-回收趋势`" />
    </section>

    <!-- 测评 -->
    <section v-if="evaluation" class="report-card">
      <h2>测评汇总</h2>
      <DataEvaluationStat :data="evaluation" :title="data.title" />
    </section>

    <!-- 分题统计 -->
    <section class="report-card">
      <h2>分题统计</h2>
      <ElEmpty
        v-if="data.questions.length === 0"
        :image-size="80"
        description="没有可以统计的题目"
      />
      <div v-else class="flex flex-col gap-16px">
        <DataStatCard
          v-for="(stat, index) in data.questions"
          :key="stat.questionKey"
          public-mode
          :hide-empty="false"
          :index="index + 1"
          :stat="stat"
        />
      </div>
    </section>
    <SurveyPrint ref="printRef" />
  </div>
</template>

<style lang="scss" scoped>
.report-page {
  display: flex;
  max-width: 1080px;
  padding: 24px 16px 40px;
  margin: 0 auto;
  box-sizing: border-box;
  flex-direction: column;
  gap: 16px;
}

.report-card {
  min-width: 0;
  padding: 24px;
  background: var(--survey-surface);
  border-radius: 8px;

  h2 {
    margin: 0 0 16px;
    font-size: 17px;
    font-weight: 600;
  }
}

@media (width <= 640px) {
  .report-page {
    padding: 0 0 24px;
    gap: 8px;
  }

  .report-card {
    padding: 16px;
    border-radius: 0;
  }
}
</style>
