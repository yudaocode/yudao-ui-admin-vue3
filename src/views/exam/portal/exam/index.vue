<!-- 我的考试 -->
<script lang="ts" setup>
import type { ExamPortalAnswerRespVO } from '@/api/exam/portal/answer'
import type { ExamPortalExamOverviewRespVO } from '@/api/exam/portal/exam'

import { getAnswerPage } from '@/api/exam/portal/answer'
import { getExamOverview } from '@/api/exam/portal/exam'
import { DICT_TYPE, ExamFavoriteBizTypeEnum, ExamPortalExamSortOptions } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { ExamFavoriteButton } from '@/views/exam/portal/favorite/components'

import { ExamPortalExamCard } from './components'
import PreCheck from './modules/pre-check.vue'
import RankDialog from './modules/rank-dialog.vue'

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
const sortByHeat = ref(false) // 是否按热度排序；否则按截止时间
const onlyFavorite = ref(false) // 是否只看已收藏
const now = ref(0) // 当前的服务器时间
const preCheckRef = ref<InstanceType<typeof PreCheck>>()
const rankDialogRef = ref<InstanceType<typeof RankDialog>>()
let clockOffset = 0 // 服务器时间与 performance.now() 的差值
let timer: number | undefined
let refreshing = false // 是否正在因为到时间而刷新
let deactivated = false // 是否离开过页面

const countItems = computed(() => [
  { label: '待考', value: overview.value?.pendingCount, color: 'var(--el-color-primary)' },
  { label: '进行中', value: overview.value?.answeringCount, color: 'var(--el-color-danger)' },
  {
    label: '已完成 · 通过',
    value: overview.value && `${overview.value.finishedCount} · ${overview.value.passedCount}`,
    color: 'var(--el-color-success)'
  }
])

const exams = computed(() => {
  const result = (overview.value?.exams ?? []).filter(
    (exam) => !onlyFavorite.value || exam.favorite
  )
  if (!sortByHeat.value) {
    return result
  }
  return result.sort(
    (a, b) =>
      (b.attemptUserCount ?? 0) - (a.attemptUserCount ?? 0) ||
      (b.favoriteCount ?? 0) - (a.favoriteCount ?? 0)
  )
}) // 展示的考试列表；后端已按截止时间排序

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

/** 打开考前确认弹窗 */
async function handleOpenPreCheck(examinationId: number) {
  try {
    await preCheckRef.value?.open(examinationId)
  } catch {
    // 加载失败时，请求层已提示原因，弹窗已关闭
  }
}

/** 继续考试 */
function handleContinue(answerId?: number) {
  if (answerId) {
    void router.push({ name: 'ExamPortalAnswer', query: { id: answerId } })
  }
}

/** 查看答卷 */
function handleDetail(answerId: number) {
  void router.push({ name: 'ExamPortalAnswerDetail', query: { id: answerId } })
}

/** 考试返回后，刷新列表 */
onActivated(() => {
  if (deactivated) {
    handleRefresh()
  }
  deactivated = false
})
onDeactivated(() => (deactivated = true))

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
    <template #header>
      <div class="ml-auto flex flex-wrap items-center gap-16px">
        <ElCheckbox v-model="onlyFavorite">只看已收藏</ElCheckbox>
        <ElRadioGroup v-model="sortByHeat">
          <ElRadioButton
            v-for="item in ExamPortalExamSortOptions"
            :key="item.label"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadioButton>
        </ElRadioGroup>
      </div>
    </template>
    <div v-loading="overviewLoading" class="min-h-120px">
      <ElEmpty
        v-if="!overviewLoading && exams.length === 0"
        :description="onlyFavorite ? '暂无已收藏的考试' : '暂无需要参加的考试'"
        :image-size="80"
      />
      <div class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),420px))] gap-16px">
        <ExamPortalExamCard
          v-for="exam in exams"
          :key="exam.id"
          :exam="exam"
          :now="now"
          @continue="handleContinue"
          @favorite="handleRefresh"
          @start="handleOpenPreCheck"
        />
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
      <ElTableColumn align="center" label="操作" width="200">
        <template #default="scope">
          <ElButton
            v-if="scope.row.scoreVisible && !scope.row.invalid"
            link
            type="primary"
            @click="handleDetail(scope.row.id)"
          >
            查看答卷
          </ElButton>
          <ElButton
            v-if="scope.row.scoreVisible && !scope.row.invalid && scope.row.rankVisible"
            link
            type="primary"
            @click="rankDialogRef?.open(scope.row.examinationId, scope.row.examName)"
          >
            排行榜
          </ElButton>
          <!-- 考试已删除时，只允许取消收藏 -->
          <ExamFavoriteButton
            v-if="scope.row.examName || scope.row.favorite"
            :biz-id="scope.row.examinationId"
            :biz-type="ExamFavoriteBizTypeEnum.EXAM"
            :favorite="scope.row.favorite"
            @success="handleRefresh"
          />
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
  <!-- 成绩排行榜弹窗 -->
  <RankDialog ref="rankDialogRef" />
</template>
