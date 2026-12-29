<!-- 我的考试 -->
<script lang="ts" setup>
import type { ExamPortalAnswerRespVO } from '@/api/exam/portal/answer'
import type { ExamPortalExamOverviewRespVO, ExamPortalExamRespVO } from '@/api/exam/portal/exam'

import { getAnswerPage } from '@/api/exam/portal/answer'
import { getExamOverview } from '@/api/exam/portal/exam'
import { DICT_TYPE, ExamPortalExamStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter, formatDateTime } from '@/utils/date'

import PreCheck from './modules/pre-check.vue'

defineOptions({ name: 'ExamPortalExam' })

const router = useRouter()

const overviewLoading = ref(true) // 概览的加载中
const overview = ref<ExamPortalExamOverviewRespVO>() // 考试概览
const loading = ref(true) // 历史成绩的加载中
const list = ref<ExamPortalAnswerRespVO[]>([]) // 历史成绩列表
const total = ref(0) // 历史成绩总数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10
}) // 查询参数
const now = ref(0) // 当前的服务器时间
const preCheckRef = ref<InstanceType<typeof PreCheck>>()
let clockOffset = 0 // 服务器时间与 performance.now() 的差值
let timer: number | undefined
let refreshing = false // 是否正在因为到时间而刷新

const countItems = computed(() => [
  { label: '待考', value: overview.value?.pendingCount, color: 'var(--el-color-primary)' },
  { label: '进行中', value: overview.value?.answeringCount, color: 'var(--el-color-danger)' },
  {
    label: '已完成 · 通过',
    value: overview.value && `${overview.value.finishedCount} · ${overview.value.passedCount}`,
    color: 'var(--el-color-success)'
  }
])

/** 查询考试概览 */
async function getOverview() {
  overviewLoading.value = true
  try {
    overview.value = await getExamOverview()
    clockOffset = Number(overview.value.serverTime) - performance.now()
    now.value = clockOffset + performance.now()
  } finally {
    overviewLoading.value = false
  }
}

/** 查询历史成绩 */
async function getList() {
  loading.value = true
  try {
    const data = await getAnswerPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 刷新页面数据 */
function handleRefresh() {
  void getOverview()
  void getList()
}

/** 格式化倒计时 */
function formatCountdown(time?: Date) {
  const seconds = Math.max(Math.ceil((Number(time ?? 0) - now.value) / 1000), 0)
  const days = Math.floor(seconds / 86400)
  const clock = [
    Math.floor((seconds % 86400) / 3600),
    Math.floor((seconds % 3600) / 60),
    seconds % 60
  ]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
  return days > 0 ? `${days} 天 ${clock}` : clock
}

/** 更新时钟；有考试到达开考、截止时间时，重新查询 */
async function handleTick() {
  const last = now.value
  now.value = clockOffset + performance.now()
  const changed = overview.value?.exams.some((exam) =>
    [exam.startTime, exam.deadlineTime ?? exam.entryEndTime].some((value) => {
      const time = Number(value)
      return time > last && time <= now.value
    })
  )
  if (changed && !refreshing) {
    refreshing = true
    try {
      await getOverview()
    } finally {
      refreshing = false
    }
  }
}

/** 继续考试 */
function handleContinue(answerId?: number) {
  if (answerId) {
    void router.push({ name: 'ExamPortalAnswer', params: { answerId } })
  }
}

/** 查看答卷 */
function handleDetail(answerId: number) {
  void router.push({ name: 'ExamAnswerDetail', params: { answerId }, query: { scene: 'portal' } })
}

/** 是否未开始 */
function isNotStarted(exam: ExamPortalExamRespVO) {
  return exam.displayStatus === ExamPortalExamStatusEnum.NOT_STARTED
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
  timer = window.setInterval(handleTick, 1000)
})

/** 销毁 */
onBeforeUnmount(() => window.clearInterval(timer))
</script>

<template>
  <!-- 考试概览 -->
  <ContentWrap>
    <div class="flex flex-wrap items-center gap-40px">
      <div v-for="item in countItems" :key="item.label">
        <div class="text-[var(--el-text-color-secondary)]">{{ item.label }}</div>
        <div class="mt-4px h-32px text-24px font-bold" :style="{ color: item.color }">
          {{ item.value }}
        </div>
      </div>
      <ElButton class="ml-auto" @click="handleRefresh">
        <Icon class="mr-5px" icon="ep:refresh" />
        刷新
      </ElButton>
    </div>
  </ContentWrap>

  <!-- 进行中与待考 -->
  <ContentWrap title="进行中与待考">
    <div v-loading="overviewLoading" class="min-h-120px">
      <ElEmpty
        v-if="!overviewLoading && !overview?.exams.length"
        :image-size="80"
        description="暂无需要参加的考试"
      />
      <div class="exam-grid">
        <div v-for="exam in overview?.exams" :key="exam.id" class="exam-card">
          <div class="flex items-start gap-8px">
            <div class="min-w-0 flex-1 break-words text-16px font-bold">{{ exam.name }}</div>
            <DictTag
              :type="DICT_TYPE.EXAM_PORTAL_EXAM_STATUS"
              :value="exam.displayStatus"
              class="flex-none"
            />
          </div>
          <dl class="exam-card__info">
            <dt>考试时间</dt>
            <dd>{{ formatDateTime(exam.startTime) }} 至 {{ formatDateTime(exam.endTime) }}</dd>
            <dt>作答限时</dt>
            <dd>{{ exam.durationMinutes > 0 ? `${exam.durationMinutes} 分钟` : '不限' }}</dd>
            <dt>总分 / 及格</dt>
            <dd>{{ exam.fullScore }} / {{ exam.passScore }} 分</dd>
            <dt>剩余次数</dt>
            <dd>{{ exam.remainingCount == null ? '不限' : `${exam.remainingCount} 次` }}</dd>
          </dl>
          <ElButton
            v-if="exam.displayStatus === ExamPortalExamStatusEnum.ANSWERING"
            class="w-full"
            type="danger"
            @click="handleContinue(exam.answeringAnswerId)"
          >
            继续考试（剩余 {{ formatCountdown(exam.deadlineTime) }}）
          </ElButton>
          <ElButton v-else-if="isNotStarted(exam)" class="w-full" disabled>
            距开考 {{ formatCountdown(exam.startTime) }}
          </ElButton>
          <ElButton v-else class="w-full" type="primary" @click="preCheckRef?.open(exam.id)">
            {{ exam.displayStatus === ExamPortalExamStatusEnum.RETAKE ? '补考' : '开始考试' }}
          </ElButton>
        </div>
      </div>
    </div>
  </ContentWrap>

  <!-- 历史成绩 -->
  <ContentWrap title="历史成绩">
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="考试名称" min-width="220" prop="examName" show-overflow-tooltip />
      <ElTableColumn align="center" label="作答次数" width="100">
        <template #default="scope">第 {{ scope.row.attemptIndex }} 次</template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="交卷时间"
        prop="submitTime"
        width="180"
      />
      <ElTableColumn align="center" label="交卷方式" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.EXAM_SUBMIT_TYPE" :value="scope.row.submitType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="成绩" width="130">
        <template #default="scope">
          <ElTag v-if="scope.row.invalid" type="danger">违纪作废</ElTag>
          <span v-else-if="scope.row.scoreVisible">
            {{ scope.row.totalScore }} / {{ scope.row.fullScore }}
          </span>
          <ElTag v-else type="info">待公布</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="结果" width="100">
        <template #default="scope">
          <ElTag
            v-if="scope.row.scoreVisible && !scope.row.invalid"
            :type="scope.row.passed ? 'success' : 'danger'"
          >
            {{ scope.row.passed ? '及格' : '不及格' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="操作" width="110">
        <template #default="scope">
          <ElButton
            v-if="scope.row.scoreVisible && !scope.row.invalid"
            link
            type="primary"
            @click="handleDetail(scope.row.id)"
          >
            查看答卷
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 考前确认弹窗 -->
  <PreCheck ref="preCheckRef" @success="handleContinue" />
</template>

<style lang="scss" scoped>
.exam-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 420px));
  gap: 16px;
}

.exam-card {
  display: flex;
  flex-direction: column;
  padding: 16px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 6px;

  &__info {
    display: grid;
    flex: 1;
    grid-template-columns: 80px 1fr;
    gap: 6px 8px;
    margin: 12px 0 16px;
    font-size: 13px;

    dt {
      color: var(--el-text-color-secondary);
    }

    dd {
      margin: 0;
    }
  }
}

@media (width <= 480px) {
  .exam-grid {
    grid-template-columns: 1fr;
  }
}
</style>
