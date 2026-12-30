<!-- 考情统计与试题勘误 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import type {
  ExamAnswerActivityRespVO,
  ExamRankRespVO,
  ExamStatisticsRespVO
} from '@/api/exam/examination/statistics'

import {
  getAnswerActivity,
  getRankList,
  getStatisticsSummary
} from '@/api/exam/examination/statistics'
import { Echart } from '@/components/echart'
import { DICT_TYPE, ExamQuestionTypeEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { ExamRankColors, formatRate, formatUsedTime } from '@/views/exam/utils'

import CheatEventList from './cheat-event-list.vue'
import CorrectionForm from './correction-form.vue'
import OptionStat from './option-stat.vue'

defineOptions({ name: 'ExamStatisticsPanel' })

const props = defineProps<{
  active: boolean // 是否为当前页签
  examinationId: number // 考试编号
  readonly: boolean // 是否只能查看
}>()

const loading = ref(true)
const data = ref<ExamStatisticsRespVO>()
const rankData = ref<ExamRankRespVO>() // 成绩排名
const activity = ref<ExamAnswerActivityRespVO>() // 答题活跃度
const cheatEventListRef = ref<InstanceType<typeof CheatEventList>>()
const correctionFormRef = ref<InstanceType<typeof CorrectionForm>>()
const optionStatRef = ref<InstanceType<typeof OptionStat>>()

const overviewItems = computed(() => {
  const overview = data.value?.overview
  return [
    { label: '应考', value: overview?.candidateCount },
    { label: '实考', value: overview?.attendCount },
    { label: '缺考', value: overview?.absentCount },
    { label: '及格', value: overview?.passCount },
    { label: '不及格', value: overview?.failCount },
    { label: '违纪', value: overview?.violationCount },
    { label: '及格率', value: formatRate(overview?.passRate) },
    { label: '平均分', value: overview?.avgScore },
    { label: '最高分', value: overview?.maxScore },
    { label: '最低分', value: overview?.minScore },
    { label: '标准差', value: overview?.sdScore }
  ]
})
const chartOptions = computed<EChartsOption>(() => ({
  grid: { left: 50, right: 20, top: 40, bottom: 40 },
  tooltip: { trigger: 'axis' },
  xAxis: {
    type: 'category',
    name: '得分率',
    data: data.value?.scoreRanges.map((item) => item.name) ?? []
  },
  yAxis: { type: 'value', name: '人数', minInterval: 1 },
  series: [
    {
      name: '人数',
      type: 'bar',
      barMaxWidth: 48,
      label: { show: true, position: 'top' },
      data: data.value?.scoreRanges.map((item) => item.count) ?? []
    }
  ]
}))

const activityChartOptions = computed<EChartsOption>(() => ({
  grid: { left: 50, right: 50, top: 50, bottom: 40 },
  legend: { top: 0, data: ['进场人数', '交卷人数', '答题活跃度'] },
  tooltip: { trigger: 'axis' },
  xAxis: { type: 'category', boundaryGap: false, data: activity.value?.timeLabels ?? [] },
  yAxis: [
    { type: 'value', name: '人数', minInterval: 1 },
    { type: 'value', name: '作答题次', minInterval: 1, splitLine: { show: false } }
  ],
  series: [
    { name: '进场人数', type: 'line', showSymbol: false, data: activity.value?.entryCounts ?? [] },
    { name: '交卷人数', type: 'line', showSymbol: false, data: activity.value?.submitCounts ?? [] },
    {
      name: '答题活跃度',
      type: 'line',
      yAxisIndex: 1,
      showSymbol: false,
      data: activity.value?.answerCounts ?? []
    }
  ]
}))

/** 加载统计 */
async function loadData() {
  loading.value = true
  try {
    const [statistics, rank, answerActivity] = await Promise.all([
      getStatisticsSummary(props.examinationId),
      getRankList(props.examinationId),
      getAnswerActivity(props.examinationId)
    ])
    data.value = statistics
    rankData.value = rank
    activity.value = answerActivity
  } finally {
    loading.value = false
  }
}

/** 切回当前页签时，刷新统计 */
watch(
  () => props.active,
  (active) => {
    if (active) {
      loadData()
      cheatEventListRef.value?.refresh()
    }
  }
)

/** 初始化 */
onMounted(loadData)
</script>

<template>
  <div v-loading="loading">
    <div class="grid grid-cols-[repeat(auto-fit,minmax(100px,1fr))] gap-12px">
      <div
        v-for="item in overviewItems"
        :key="item.label"
        class="rounded-6px bg-[var(--el-fill-color-light)] p-12px text-center"
      >
        <div class="text-[var(--el-text-color-secondary)]">{{ item.label }}</div>
        <div class="mt-6px h-28px text-20px font-bold">{{ item.value }}</div>
      </div>
    </div>
    <ElRow :gutter="16">
      <ElCol :span="12" :xs="24">
        <h4 class="mb-10px mt-20px">分数段分布</h4>
        <Echart v-if="data" :options="chartOptions" height="280px" />
      </ElCol>
      <ElCol :span="12" :xs="24">
        <h4 class="mb-10px mt-20px">部门对比</h4>
        <ElTable :data="data?.depts ?? []" max-height="280">
          <ElTableColumn label="部门" min-width="120">
            <template #default="scope">{{ scope.row.deptName || '未分配部门' }}</template>
          </ElTableColumn>
          <ElTableColumn align="center" label="应考" prop="candidateCount" width="70" />
          <ElTableColumn align="center" label="实考" prop="attendCount" width="70" />
          <ElTableColumn align="center" label="及格" prop="passCount" width="70" />
          <ElTableColumn align="center" label="及格率" width="90">
            <template #default="scope">{{ formatRate(scope.row.passRate) }}</template>
          </ElTableColumn>
          <ElTableColumn align="center" label="平均分" prop="avgScore" width="90" />
        </ElTable>
      </ElCol>
    </ElRow>

    <h4 class="mb-10px mt-20px">
      答题活跃度趋势
      <span class="ml-8px text-13px text-[var(--el-text-color-secondary)] font-normal">
        每 {{ activity?.intervalMinutes ?? 0 }} 分钟统计一次，作答题次按试题的最后保存时间计算
      </span>
    </h4>
    <Echart v-if="activity" :options="activityChartOptions" height="300px" />

    <CheatEventList
      ref="cheatEventListRef"
      :examination-id="examinationId"
      :overview="data?.overview"
    />

    <h4 class="mb-10px mt-20px">
      成绩排名
      <span class="ml-8px text-13px text-[var(--el-text-color-secondary)] font-normal">
        共 {{ rankData?.totalCount ?? 0 }} 人参与排名，不包含违纪与未出分的考生
      </span>
    </h4>
    <ElTable :data="rankData?.list ?? []" max-height="480">
      <ElTableColumn align="center" label="名次" width="80">
        <template #default="scope">
          <ElTag
            v-if="ExamRankColors[scope.row.rank]"
            :color="ExamRankColors[scope.row.rank]"
            class="!border-none"
            effect="dark"
            round
          >
            {{ scope.row.rank }}
          </ElTag>
          <span v-else>{{ scope.row.rank }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="考生姓名" min-width="120" prop="nickname" show-overflow-tooltip />
      <ElTableColumn label="部门" min-width="120" prop="deptName" show-overflow-tooltip />
      <ElTableColumn align="center" label="成绩" prop="score" width="90" />
      <ElTableColumn align="center" label="结果" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.EXAM_PASS_STATUS" :value="scope.row.passStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="用时" width="150">
        <template #default="scope">{{ formatUsedTime(scope.row.durationSeconds) }}</template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="交卷时间"
        prop="submitTime"
        width="180"
      />
    </ElTable>

    <h4 class="mb-10px mt-20px">单题分析</h4>
    <ElTable :data="data?.questions ?? []" max-height="480">
      <ElTableColumn label="题型" align="center" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.EXAM_QUESTION_TYPE" :value="scope.row.questionType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="题干" min-width="260" show-overflow-tooltip>
        <template #default="scope">
          <ElTag v-if="scope.row.corrected" class="mr-6px" size="small" type="warning">
            已勘误
          </ElTag>
          {{ scope.row.stemText }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="作答数" prop="answerCount" width="80" />
      <ElTableColumn align="center" label="正确率" prop="rightRate" sortable width="160">
        <template #default="scope">
          <ElProgress
            v-if="scope.row.rightRate !== undefined && scope.row.rightRate !== null"
            :percentage="scope.row.rightRate"
            :color="scope.row.rightRate < 60 ? 'var(--el-color-danger)' : 'var(--el-color-success)'"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="得分率" width="90">
        <template #default="scope">{{ formatRate(scope.row.scoreRate) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="操作" width="150">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="optionStatRef?.open(examinationId, scope.row.questionId)"
          >
            作答分布
          </ElButton>
          <ElButton
            v-if="!readonly && scope.row.questionType !== ExamQuestionTypeEnum.ESSAY"
            v-hasPermi="['exam:examination:correct']"
            link
            type="danger"
            @click="correctionFormRef?.open(examinationId, scope.row.questionId)"
          >
            勘误
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </div>

  <!-- 作答分布弹窗 -->
  <OptionStat ref="optionStatRef" />
  <!-- 勘误弹窗 -->
  <CorrectionForm ref="correctionFormRef" @success="loadData" />
</template>
