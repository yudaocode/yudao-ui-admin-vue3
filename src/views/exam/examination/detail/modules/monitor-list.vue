<!-- 在考监控：上一次请求完成后，间隔 15 秒刷新；切换标签或页面不可见时暂停 -->
<script lang="ts" setup>
import type {
  ExamMonitorAnswerPageReqVO,
  ExamMonitorAnswerRespVO,
  ExamMonitorSummaryRespVO
} from '@/api/exam/examination/monitor'

import { useDocumentVisibility, useTimeoutFn } from '@vueuse/core'

import { pauseExam, resumeExam } from '@/api/exam/examination'
import {
  forceSubmitAnswer,
  getMonitorAnswerPage,
  getMonitorSummary,
  violateAnswer,
  warnAnswer
} from '@/api/exam/examination/monitor'
import { DICT_TYPE, ExamAnswerStatusEnum, ExamMonitorOnlineOptions } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { ExamEventTimeline } from '@/views/exam/examination/components'

import MonitorExtendForm from './monitor-extend-form.vue'

defineOptions({ name: 'ExamMonitorList' })

const props = defineProps<{
  examinationId: number // 考试编号
  active: boolean // 是否正在展示
  readonly: boolean // 是否只能查看
  paused: boolean // 考试是否已暂停
  ended: boolean // 考试是否已截止
}>()
const emit = defineEmits<{
  change: [] // 暂停或恢复考试后，需要重新加载考试
}>()

const REFRESH_INTERVAL = 15 * 1000 // 刷新间隔，单位：毫秒

const message = useMessage()

const loading = ref(false)
const pauseLoading = ref(false)
const summary = ref<ExamMonitorSummaryRespVO>()
const total = ref(0)
const list = ref<ExamMonitorAnswerRespVO[]>([])
const queryParams = reactive<ExamMonitorAnswerPageReqVO>({
  pageNo: 1,
  pageSize: 20,
  examinationId: props.examinationId,
  nickname: undefined,
  status: undefined,
  online: undefined
})
const refreshTime = ref<Date>() // 最近一次刷新的时间
const documentVisibility = useDocumentVisibility()
const timelineRef = ref<InstanceType<typeof ExamEventTimeline>>()
const extendFormRef = ref<InstanceType<typeof MonitorExtendForm>>()
let latestRequestSeq = 0 // 最近一次请求的序号，只展示最后一次的结果
let unmounted = false // 是否已卸载；卸载后不再安排刷新

const summaryItems = computed(() => [
  { label: '应考', value: summary.value?.candidateCount },
  { label: '未开考', value: summary.value?.notStartedCount },
  { label: '答题中', value: summary.value?.answeringCount },
  { label: '在线', value: summary.value?.onlineCount },
  { label: '已交卷', value: summary.value?.submittedCount },
  { label: '切屏告警', value: summary.value?.warnCount, danger: true }
])

const { start: startTimer, stop: stopTimer } = useTimeoutFn(refreshSilently, REFRESH_INTERVAL, {
  immediate: false
})

/** 加载汇总与列表；忽略过期的响应，避免覆盖新的筛选、翻页结果 */
async function loadData() {
  const requestSeq = ++latestRequestSeq
  const [summaryData, pageData] = await Promise.all([
    getMonitorSummary(props.examinationId),
    getMonitorAnswerPage(queryParams)
  ])
  if (unmounted || requestSeq !== latestRequestSeq) {
    return
  }
  summary.value = summaryData
  refreshTime.value = new Date()
  list.value = pageData.list
  total.value = pageData.total
}

/** 定时刷新，不展示加载状态 */
async function refreshSilently() {
  stopTimer()
  try {
    await loadData()
  } finally {
    if (!unmounted && props.active && documentVisibility.value === 'visible') {
      startTimer()
    }
  }
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    await refreshSilently()
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 输入原因；取消时返回空 */
async function promptText(content: string, title: string) {
  try {
    const { value } = await message.prompt(content, title)
    const text = value?.trim()
    if (!text) {
      message.warning('内容不能为空')
      return undefined
    }
    if (text.length > 200) {
      message.warning('内容长度不能超过 200 个字符')
      return undefined
    }
    return text
  } catch {
    return undefined
  }
}

/** 暂停或恢复考试；失败时也重新加载考试，避免其他监考已操作过，仍展示旧状态 */
async function handlePause() {
  const paused = props.paused
  try {
    await message.confirm(
      paused
        ? '恢复后，答题中的考生按暂停时长顺延截止时间，确认恢复考试吗？'
        : '暂停后，考生不能开考、作答与交卷，确认暂停考试吗？'
    )
  } catch {
    return
  }
  pauseLoading.value = true
  try {
    await (paused ? resumeExam(props.examinationId) : pauseExam(props.examinationId))
    message.success('操作成功')
  } finally {
    pauseLoading.value = false
    emit('change')
  }
  await handleRefresh()
}

/** 发送警告 */
async function handleWarn(row: ExamMonitorAnswerRespVO) {
  const text = await promptText('警告会在 30 秒内弹出到考生的页面', `警告「${row.nickname}」`)
  if (!text) {
    return
  }
  await warnAnswer({ answerId: row.id, message: text })
  message.success('操作成功')
  await handleRefresh()
}

/** 强制收卷 */
async function handleForceSubmit(row: ExamMonitorAnswerRespVO) {
  try {
    await message.confirm(
      `确认收「${row.nickname}」的答卷吗？收卷后按已保存的作答判分，还没有保存的作答不计分`
    )
  } catch {
    return
  }
  await forceSubmitAnswer(row.id)
  message.success('操作成功')
  await handleRefresh()
}

/** 违纪作废 */
async function handleViolate(row: ExamMonitorAnswerRespVO) {
  const text = await promptText(
    '作废后，考生本场考试记为违纪，不能再次考试。请输入违纪原因',
    `作废「${row.nickname}」的答卷`
  )
  if (!text) {
    return
  }
  await violateAnswer({ answerId: row.id, reason: text })
  message.success('操作成功')
  await handleRefresh()
}

watch(
  () => props.active && documentVisibility.value === 'visible',
  (visible) => {
    if (visible) {
      refreshSilently()
    } else {
      stopTimer()
    }
  },
  { immediate: true }
)

/** 销毁 */
onBeforeUnmount(() => (unmounted = true))
</script>

<template>
  <div class="mb-15px flex flex-wrap items-center gap-24px">
    <ElStatistic
      v-for="item in summaryItems"
      :key="item.label"
      :title="item.label"
      :value="item.value ?? 0"
      :value-style="item.danger && item.value ? { color: 'var(--el-color-danger)' } : {}"
      class="min-w-90px"
    />
    <div class="ml-auto flex items-center gap-12px text-[var(--el-text-color-secondary)]">
      每 15 秒刷新，更新于 {{ formatDate(refreshTime, 'HH:mm:ss') }}
      <!-- 暂停期间可能已过截止时间，此时仍需要恢复 -->
      <ElButton
        v-if="!readonly && (paused || !ended)"
        v-hasPermi="['exam:examination:monitor']"
        :loading="pauseLoading"
        :type="paused ? 'success' : 'danger'"
        @click="handlePause"
      >
        <Icon :icon="paused ? 'ep:video-play' : 'ep:video-pause'" class="mr-5px" />
        {{ paused ? '恢复考试' : '暂停考试' }}
      </ElButton>
    </div>
  </div>
  <ElForm :inline="true" :model="queryParams" label-width="68px" @submit.prevent>
    <ElFormItem label="姓名">
      <ElInput
        v-model="queryParams.nickname"
        class="!w-240px"
        clearable
        placeholder="请输入姓名"
        @change="handleQuery"
      />
    </ElFormItem>
    <ElFormItem label="答卷状态">
      <ElSelect
        v-model="queryParams.status"
        class="!w-240px"
        clearable
        placeholder="请选择答卷状态"
        @change="handleQuery"
      >
        <ElOption
          v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_ANSWER_STATUS)"
          :key="dict.value"
          :label="dict.label"
          :value="dict.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="连接">
      <ElSelect
        v-model="queryParams.online"
        class="!w-240px"
        clearable
        placeholder="请选择"
        @change="handleQuery"
      >
        <ElOption
          v-for="item in ExamMonitorOnlineOptions"
          :key="String(item.value)"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem>
      <ElButton @click="handleRefresh">
        <Icon class="mr-5px" icon="ep:refresh" />
        刷新
      </ElButton>
    </ElFormItem>
  </ElForm>

  <ElTable v-loading="loading" :data="list" row-key="id">
    <ElTableColumn label="考生" min-width="130">
      <template #default="scope">
        <ElButton link type="primary" @click="timelineRef?.open(scope.row)">
          {{ scope.row.nickname }}
        </ElButton>
        <div class="text-12px text-[var(--el-text-color-secondary)]">{{ scope.row.deptName }}</div>
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="状态" width="100">
      <template #default="scope">
        <DictTag :type="DICT_TYPE.EXAM_ANSWER_STATUS" :value="scope.row.status" />
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="答题进度" width="150">
      <template #default="scope">
        <ElProgress
          :percentage="Math.round((scope.row.answeredCount * 100) / (scope.row.totalCount || 1))"
          :show-text="false"
        />
        {{ scope.row.answeredCount }} / {{ scope.row.totalCount }} 题
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="截止时间 / 交卷" width="150">
      <template #default="scope">
        <template v-if="scope.row.status === ExamAnswerStatusEnum.ANSWERING">
          {{ formatDate(scope.row.deadlineTime, 'HH:mm:ss') }}
          <div v-if="scope.row.extraMinutes" class="text-12px text-[var(--el-color-success)]">
            个人加时 {{ scope.row.extraMinutes }} 分钟
          </div>
        </template>
        <DictTag v-else :type="DICT_TYPE.EXAM_SUBMIT_TYPE" :value="scope.row.submitType" />
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="切屏" width="80">
      <template #default="scope">
        <ElTag :type="scope.row.switchCount > 0 ? 'warning' : 'info'">
          {{ scope.row.switchCount }}
        </ElTag>
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="连接 / IP" min-width="150">
      <template #default="scope">
        <template v-if="scope.row.status === ExamAnswerStatusEnum.ANSWERING">
          <span
            :class="
              scope.row.online ? 'text-[var(--el-color-success)]' : 'text-[var(--el-color-danger)]'
            "
          >
            {{ scope.row.online ? '在线' : '离线' }}
          </span>
        </template>
        <div class="text-12px text-[var(--el-text-color-secondary)]">{{ scope.row.userIp }}</div>
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" fixed="right" label="操作" width="220">
      <template #default="scope">
        <template v-if="!readonly">
          <template v-if="scope.row.status === ExamAnswerStatusEnum.ANSWERING">
            <ElButton
              v-hasPermi="['exam:examination:monitor']"
              link
              type="warning"
              @click="handleWarn(scope.row)"
            >
              警告
            </ElButton>
            <ElButton
              v-hasPermi="['exam:examination:monitor']"
              link
              type="primary"
              @click="extendFormRef?.open(scope.row)"
            >
              补时
            </ElButton>
            <ElButton
              v-hasPermi="['exam:examination:monitor']"
              link
              type="danger"
              @click="handleForceSubmit(scope.row)"
            >
              收卷
            </ElButton>
          </template>
          <ElButton
            v-if="scope.row.status !== ExamAnswerStatusEnum.INVALID"
            v-hasPermi="['exam:examination:monitor']"
            link
            type="danger"
            @click="handleViolate(scope.row)"
          >
            作废
          </ElButton>
        </template>
      </template>
    </ElTableColumn>
  </ElTable>
  <!-- 分页 -->
  <Pagination
    v-model:limit="queryParams.pageSize"
    v-model:page="queryParams.pageNo"
    :total="total"
    @pagination="handleRefresh"
  />

  <!-- 时间线弹窗 -->
  <ExamEventTimeline ref="timelineRef" />
  <!-- 补时弹窗 -->
  <MonitorExtendForm ref="extendFormRef" @success="handleRefresh" />
</template>
