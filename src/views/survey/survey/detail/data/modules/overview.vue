<!-- 数据：概览 -->
<script lang="ts" setup>
import type { MetricItem } from '../utils'
import type { SurveyStatisticsItemVO } from '@/api/survey/statistics'

import { getSurveyStatisticsTrend } from '@/api/survey/statistics'
import { SurveyAnswerStatusEnum } from '@/utils/constants'
import { formatDate, getDateRange } from '@/utils/date'
import {
  buildDistributionOption,
  buildTrendOption,
  canWriteSurvey,
  formatAnswerDuration,
  formatRate
} from '@/views/survey/utils'

import { useDataContext } from '../use-data-context'
import DataMetricCards from './metric-cards.vue'
import DataStatChart from './stat-chart.vue'

defineOptions({ name: 'SurveyDataOverview' })

const DAY_MILLIS = 24 * 60 * 60 * 1000
const MAX_DAYS = { DAY: 90, HOUR: 3 } // 各粒度允许的最大天数

const message = useMessage()
const router = useRouter()
const { anonymous, loadOverview, navigate, overview, survey, surveyId } = useDataContext()

const loading = ref(false)
const trendFailed = ref(false)
const granularity = ref<'DAY' | 'HOUR'>('DAY')
const dateRange = ref<[Date, Date]>(getRecentDays(30))
const trend = ref<{ count: number; name: string }[]>([])

const recoveryTip = computed(() => {
  const data = overview.value
  if (typeof data?.respondentCount === 'number') {
    return `已提交 ${data.filledCount} 人 ÷ 名单 ${data.respondentCount} 人，名单为空时显示「-」`
  }
  return '有效答卷 ÷ 浏览量，没有浏览时显示「-」'
})
const metrics = computed<MetricItem[]>(() => {
  const data = overview.value
  if (!data) {
    return []
  }
  return [
    {
      label: '有效答卷',
      value: String(data.answerCount),
      onClick: () => navigate('answer', { status: SurveyAnswerStatusEnum.VALID })
    },
    { label: '今日新增', value: String(data.todayCount) },
    { label: '浏览量', value: String(data.viewCount) },
    {
      label: '回收率',
      value: formatRate(data.recoveryRate) || '-',
      tip: recoveryTip.value
    },
    { label: '平均用时', value: formatAnswerDuration(data.avgDuration) || '-' },
    {
      label: '作废',
      value: String(data.invalidCount),
      onClick: () => navigate('answer', { status: SurveyAnswerStatusEnum.INVALID })
    },
    {
      label: '甄别',
      value: String(data.screenedCount),
      tip: '命中甄别条件而提前结束的答卷，不计入有效答卷',
      onClick: () => navigate('answer', { status: SurveyAnswerStatusEnum.SCREENED })
    }
  ]
})
const empty = computed(() => {
  const data = overview.value
  return !!data && data.answerCount + data.invalidCount + data.screenedCount === 0
})
const trendOption = computed(() =>
  buildTrendOption(
    trend.value.map((item) => item.name),
    trend.value.map((item) => item.count)
  )
)
const channelOption = computed(() => getItemOption(overview.value?.channels ?? []))
const deviceOption = computed(() => getItemOption(overview.value?.devices ?? []))

/** 获取最近若干天，含今天 */
function getRecentDays(days: number): [Date, Date] {
  return [new Date(Date.now() - (days - 1) * DAY_MILLIS), new Date()]
}

/** 构建分项占比图 */
function getItemOption(items: SurveyStatisticsItemVO[]) {
  const total = items.reduce((sum, item) => sum + item.count, 0)
  return buildDistributionOption(
    items.map((item) => ({
      name: item.name,
      count: item.count,
      rate: total ? item.count / total : 0
    })),
    'pie'
  )
}

/** 查询趋势 */
async function getTrend() {
  const [startTime, endTime] = getDateRange(...dateRange.value)
  loading.value = true
  trendFailed.value = false
  try {
    const list = await getSurveyStatisticsTrend({
      surveyId: surveyId.value,
      granularity: granularity.value,
      startTime,
      endTime
    })
    const format = granularity.value === 'HOUR' ? 'MM-DD HH:mm' : 'YYYY-MM-DD'
    trend.value = list.map((item) => ({ name: formatDate(item.time, format), count: item.count }))
  } catch {
    trendFailed.value = true
  } finally {
    loading.value = false
  }
}

/** 修改日期范围，超出上限时保留截止日期并提示 */
function handleRangeChange() {
  const [start, end] = dateRange.value
  const maxDays = MAX_DAYS[granularity.value]
  if (end.getTime() - start.getTime() >= maxDays * DAY_MILLIS) {
    dateRange.value = [new Date(end.getTime() - (maxDays - 1) * DAY_MILLIS), end]
    message.warning(`按${granularity.value === 'DAY' ? '日' : '小时'}查看最多 ${maxDays} 天`)
  }
  return getTrend()
}

/** 切换粒度，按小时默认看最近 3 天 */
function handleGranularityChange() {
  dateRange.value = getRecentDays(granularity.value === 'HOUR' ? MAX_DAYS.HOUR : 30)
  return getTrend()
}

/** 刷新 */
async function handleRefresh() {
  loading.value = true
  try {
    await loadOverview()
  } finally {
    await getTrend()
  }
}

/** 初始化 */
onMounted(getTrend)
</script>

<template>
  <div class="flex flex-col gap-16px p-16px">
    <DataMetricCards :items="metrics" />
    <ElEmpty v-if="empty" description="还没有收到答卷">
      <ElButton
        v-if="canWriteSurvey(survey.permissionLevel)"
        type="primary"
        @click="router.replace({ query: { id: survey.id, tab: 'publish' } })"
      >
        去投放
      </ElButton>
    </ElEmpty>
    <template v-else>
      <!-- 趋势 -->
      <section class="data-panel">
        <div class="mb-12px flex flex-wrap items-center gap-12px">
          <h3>回收趋势</h3>
          <ElRadioGroup
            v-if="!anonymous"
            v-model="granularity"
            size="small"
            aria-label="统计粒度"
            @change="handleGranularityChange"
          >
            <ElRadioButton value="DAY">按日</ElRadioButton>
            <ElRadioButton value="HOUR">按小时</ElRadioButton>
          </ElRadioGroup>
          <span v-else class="text-12px text-[var(--el-text-color-secondary)]">
            匿名问卷只提供按日统计，避免通过提交时间推断填写人
          </span>
          <div class="ml-auto flex items-center gap-8px">
            <ElDatePicker
              v-model="dateRange"
              type="daterange"
              size="small"
              :clearable="false"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              class="!w-240px"
              @change="handleRangeChange"
            />
            <ElButton size="small" :loading="loading" @click="handleRefresh">刷新</ElButton>
          </div>
        </div>
        <ElResult v-if="trendFailed" icon="error" title="趋势加载失败">
          <template #extra><ElButton @click="getTrend">重试</ElButton></template>
        </ElResult>
        <div v-else v-loading="loading">
          <DataStatChart
            :option="trendOption"
            :height="280"
            :file-name="`${survey.title}-回收趋势`"
          />
        </div>
      </section>

      <!-- 渠道与设备 -->
      <div class="grid grid-cols-2 gap-16px">
        <section class="data-panel">
          <h3 class="mb-12px">渠道分布</h3>
          <ElEmpty
            v-if="anonymous"
            :image-size="80"
            description="匿名问卷不展示渠道，避免推断填写人"
          />
          <DataStatChart
            v-else-if="overview?.channels.length"
            :option="channelOption"
            :file-name="`${survey.title}-渠道分布`"
          />
          <ElEmpty v-else :image-size="80" description="没有有效答卷" />
        </section>
        <section class="data-panel">
          <h3 class="mb-12px">设备分布</h3>
          <ElEmpty
            v-if="anonymous"
            :image-size="80"
            description="匿名问卷不展示设备，避免推断填写人"
          />
          <DataStatChart
            v-else-if="overview?.devices.length"
            :option="deviceOption"
            :file-name="`${survey.title}-设备分布`"
          />
          <ElEmpty v-else :image-size="80" description="没有有效答卷" />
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
    font-size: 15px;
    font-weight: 600;
  }
}
</style>
