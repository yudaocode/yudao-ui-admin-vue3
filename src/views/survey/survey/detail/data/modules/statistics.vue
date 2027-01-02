<!-- 数据：分题统计 -->
<script lang="ts" setup>
import type { SurveyQuestionStatRespVO } from '@/api/survey/statistics'

import { useIntersectionObserver } from '@vueuse/core'

import {
  exportSurveyStatisticsWord,
  getSurveyStatisticsEvaluation,
  getSurveyStatisticsQuestionList,
  getSurveyStatisticsTrend
} from '@/api/survey/statistics'
import { formatDate, getDateRange } from '@/utils/date'
import download from '@/utils/download'
import { SurveyPrint } from '@/views/survey/components/print'
import { canWriteSurvey } from '@/views/survey/utils'

import { useDataContext } from '../use-data-context'
import { buildReportImages } from '../utils'
import DataReportShareDialog from './report-share-dialog.vue'
import DataStatCard from './stat-card.vue'

defineOptions({ name: 'SurveyDataStatistics' })

const BATCH_SIZE = 10 // 接口单次最多统计的题数
const TREND_DAYS = 30 // 统计报告的趋势天数

const { anonymous, loadOverview, overview, survey, questions, surveyId } = useDataContext()

const loading = ref(false)
const failed = ref(false)
const printLoading = ref(false)
const wordLoading = ref(false)
const hideEmpty = ref(false)
const showRemoved = ref(true)
const channelCode = ref('') // 渠道码，空串为全部渠道
let loadId = 0 // 加载批次，切换渠道或刷新后忽略之前批次的结果
const stats = ref<SurveyQuestionStatRespVO[]>([])
const sentinelRef = ref<HTMLElement>()
const sentinelVisible = ref(false)
const printRef = ref<InstanceType<typeof SurveyPrint>>()
const reportShareRef = ref<InstanceType<typeof DataReportShareDialog>>()

const reporting = computed(() => printLoading.value || wordLoading.value) // 是否正在打印或导出报告
const hasRemoved = computed(() => questions.value.some((item) => item.removed))
const finished = computed(() => stats.value.length >= questions.value.length)
const visibleStats = computed(() =>
  stats.value.filter((item) => showRemoved.value || !item.removed)
)
const channels = computed(() =>
  anonymous.value ? [] : (overview.value?.channels ?? []).filter((item) => !!item.code)
)
const params = computed(() => ({ surveyId: surveyId.value }))

/** 加载下一批题目 */
async function loadNext() {
  const keys = questions.value
    .slice(stats.value.length, stats.value.length + BATCH_SIZE)
    .map((item) => item.key)
  if (keys.length === 0) {
    return
  }
  const currentId = loadId
  loading.value = true
  failed.value = false
  try {
    const list = await getSurveyStatisticsQuestionList(
      { ...params.value, channelCode: channelCode.value || undefined },
      keys
    )
    if (currentId !== loadId) {
      return
    }
    // 按题目顺序对齐，接口没有返回的题补为无人作答，避免下一批重复取数
    stats.value.push(
      ...keys.map((key) => list.find((item) => item.questionKey === key) ?? createEmptyStat(key))
    )
  } catch {
    failed.value = currentId === loadId
  } finally {
    // 已有新的批次时，由新批次结束加载状态
    if (currentId === loadId) {
      loading.value = false
    }
  }
}

/** 创建无人作答的统计 */
function createEmptyStat(key: string): SurveyQuestionStatRespVO {
  const item = questions.value.find((question) => question.key === key)
  return {
    questionKey: key,
    title: item?.title ?? key,
    type: item?.question.type ?? '',
    card: 'LIST',
    answerCount: 0,
    removed: item?.removed ?? false,
    statEnabled: item?.question.statEnabled !== false
  }
}

/** 刷新或切换渠道，从第一批重新加载 */
function handleRefresh() {
  loadId++
  stats.value = []
  return loadNext()
}

/** 加载全部剩余题目，返回是否成功 */
async function loadAll() {
  while (!finished.value) {
    await loadNext()
    if (failed.value) {
      return false
    }
  }
  return true
}

/** 查询报告的回收趋势与测评统计 */
async function getReportData() {
  const [startTime, endTime] = getDateRange(
    new Date(Date.now() - (TREND_DAYS - 1) * 24 * 60 * 60 * 1000),
    new Date()
  )
  const [trend, evaluation] = await Promise.all([
    getSurveyStatisticsTrend({ ...params.value, granularity: 'DAY', startTime, endTime }),
    getSurveyStatisticsEvaluation(params.value)
  ])
  return {
    trend: trend.map((item) => ({ name: formatDate(item.time), count: item.count })),
    evaluation
  }
}

/** 打印统计报告，先补齐未加载的题目 */
async function handlePrint() {
  printLoading.value = true
  try {
    if (!(await loadAll())) {
      return
    }
    const [reportData] = await Promise.all([getReportData(), loadOverview()])
    await printRef.value?.printStatistic({
      ...reportData,
      title: survey.value.title,
      overview: overview.value!,
      trendTitle: `最近 ${TREND_DAYS} 天回收趋势`,
      questions: visibleStats.value,
      hideEmpty: hideEmpty.value
    })
  } finally {
    printLoading.value = false
  }
}

/** 导出统计报告 Word，先补齐未加载的题目，用于生成图表图片 */
async function handleExportWord() {
  wordLoading.value = true
  try {
    if (!(await loadAll())) {
      return
    }
    const chartImages = buildReportImages({
      ...(await getReportData()),
      questions: visibleStats.value,
      hideEmpty: hideEmpty.value
    })
    const data = await exportSurveyStatisticsWord({
      ...params.value,
      hideEmpty: hideEmpty.value,
      showRemoved: showRemoved.value,
      chartImages
    })
    download.word(data, `${survey.value.title}_统计报告.docx`)
  } finally {
    wordLoading.value = false
  }
}

useIntersectionObserver(
  sentinelRef,
  ([entry]) => {
    sentinelVisible.value = entry.isIntersecting
  },
  { rootMargin: '300px' }
)

// 一批加载完后底部仍在可视区内时，继续加载下一批；打印与导出时由各自的流程依次加载
watch([sentinelVisible, loading], async () => {
  if (loading.value || reporting.value || failed.value || finished.value) {
    return
  }
  if (sentinelVisible.value) {
    await loadNext()
  }
})
</script>

<template>
  <div class="p-16px">
    <ElEmpty v-if="questions.length === 0" description="问卷没有可以统计的题目" />
    <template v-else>
      <div class="mb-12px flex flex-wrap items-center gap-16px">
        <ElSelect
          v-if="channels.length"
          v-model="channelCode"
          :disabled="reporting"
          :empty-values="[null, undefined]"
          filterable
          aria-label="渠道"
          class="!w-180px"
          @change="handleRefresh"
        >
          <ElOption label="全部渠道" value="" />
          <ElOption
            v-for="item in channels"
            :key="item.code"
            :label="item.name"
            :value="item.code"
          />
        </ElSelect>
        <ElCheckbox v-model="hideEmpty">隐藏没有人选的选项</ElCheckbox>
        <ElCheckbox v-if="hasRemoved" v-model="showRemoved">显示已删除的题目</ElCheckbox>
        <span class="text-13px text-[var(--el-text-color-secondary)]">
          共 {{ questions.length }} 题，{{
            channelCode ? '打印与导出仅支持全部渠道' : '只统计有效答卷'
          }}
        </span>
        <div class="ml-auto">
          <ElButton :disabled="loading || reporting" @click="handleRefresh">刷新</ElButton>
          <ElButton
            :loading="printLoading"
            :disabled="loading || wordLoading || !!channelCode"
            @click="handlePrint"
          >
            打印报告
          </ElButton>
          <ElButton
            v-hasPermi="['survey:answer:export']"
            :loading="wordLoading"
            :disabled="loading || printLoading || !!channelCode"
            @click="handleExportWord"
          >
            导出 Word
          </ElButton>
          <ElButton
            v-if="canWriteSurvey(survey.permissionLevel)"
            v-hasPermi="['survey:survey:update']"
            @click="reportShareRef?.open()"
          >
            公开统计
          </ElButton>
        </div>
      </div>
      <div class="flex flex-col gap-16px">
        <DataStatCard
          v-for="(stat, index) in visibleStats"
          :key="stat.questionKey"
          :index="index + 1"
          :stat="stat"
          :channel-code="channelCode || undefined"
          :hide-empty="hideEmpty"
        />
      </div>
      <ElResult v-if="failed" icon="error" title="统计加载失败">
        <template #extra><ElButton @click="loadNext">重试</ElButton></template>
      </ElResult>
      <div
        v-else-if="!finished"
        ref="sentinelRef"
        v-loading="loading"
        class="h-80px"
        aria-label="加载更多题目"
      ></div>
    </template>
    <SurveyPrint ref="printRef" />
    <DataReportShareDialog ref="reportShareRef" />
  </div>
</template>
