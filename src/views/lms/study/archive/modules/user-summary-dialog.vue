<!-- 学员学习总览弹窗：学习统计与全部选课记录 -->
<script lang="ts" setup>
import type {
  LmsEnrollmentPageReqVO,
  LmsEnrollmentRespVO,
  LmsEnrollmentUserSummaryRespVO
} from '@/api/lms/study/enrollment'

import { getEnrollmentPage, getEnrollmentUserSummary } from '@/api/lms/study/enrollment'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter, formatSeconds } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import LessonRecordDialog from './lesson-record-dialog.vue'

defineOptions({ name: 'LmsUserSummaryDialog' })
const emit = defineEmits<{ success: [] }>()

const dialogVisible = ref(false)
const summaryLoading = ref(false)
const summary = ref<LmsEnrollmentUserSummaryRespVO>()
const statItems = computed(() => [
  { label: '总选课数', value: summary.value?.totalCourseCount ?? 0 },
  { label: '已完课数', value: summary.value?.finishedCourseCount ?? 0 },
  { label: '学习中', value: summary.value?.learningCourseCount ?? 0 },
  { label: '总有效学时', value: formatSeconds(summary.value?.totalEffectiveDuration ?? 0) }
]) // 学习统计指标
const loading = ref(false)
const total = ref(0)
const list = ref<LmsEnrollmentRespVO[]>([])
const queryParams = reactive<LmsEnrollmentPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined
})
const recordDialogRef = ref<InstanceType<typeof LessonRecordDialog>>()

/** 打开学员的学习总览 */
async function open(userId: number) {
  summary.value = undefined
  list.value = []
  total.value = 0
  queryParams.pageNo = 1
  queryParams.userId = userId
  dialogVisible.value = true
  await Promise.all([getSummary(), getList()])
}

/** 加载学习统计 */
async function getSummary() {
  summaryLoading.value = true
  try {
    summary.value = await getEnrollmentUserSummary(queryParams.userId!)
  } finally {
    summaryLoading.value = false
  }
}

/** 加载选课记录 */
async function getList() {
  loading.value = true
  try {
    const data = await getEnrollmentPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 查看课时学习明细 */
function handleDetail(row: LmsEnrollmentRespVO) {
  recordDialogRef.value?.open(row)
}

/** 核销课时后，刷新统计与选课记录 */
async function handleRecordSuccess() {
  await Promise.all([getSummary(), getList()])
  emit('success')
}

/** 供父组件打开学员学习总览弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" max-height="65vh" scroll title="学员学习总览" width="1000">
    <div data-testid="lms-user-summary-dialog">
      <!-- 学习统计 -->
      <div v-loading="summaryLoading" class="mb-16px">
        <div class="mb-12px">
          <span class="text-16px font-bold">{{ summary?.nickname }}</span>
          <span class="ml-8px text-13px text-[var(--el-text-color-secondary)]">
            {{ summary?.deptName }}
          </span>
        </div>
        <ElRow :gutter="12">
          <ElCol v-for="item in statItems" :key="item.label" :span="6">
            <div class="rounded-4px bg-[var(--el-fill-color-light)] px-16px py-12px">
              <div class="text-13px text-[var(--el-text-color-secondary)]">{{ item.label }}</div>
              <div class="mt-4px text-20px font-bold">{{ item.value }}</div>
            </div>
          </ElCol>
        </ElRow>
      </div>
      <!-- 选课记录 -->
      <ElTable v-loading="loading" :data="list">
        <ElTableColumn label="课程" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <ElLink
              v-if="checkPermi(['lms:study-archive:query'])"
              type="primary"
              underline="never"
              @click="handleDetail(row)"
            >
              {{ row.courseName }}
            </ElLink>
            <span v-else>{{ row.courseName }}</span>
          </template>
        </ElTableColumn>
        <ElTableColumn label="来源" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.planId ? row.planName || '培训计划' : '自主选课' }}
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="状态" width="90">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.LMS_ENROLLMENT_STATUS" :value="row.status" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="进度" min-width="130">
          <template #default="{ row }"><ElProgress :percentage="row.progress" /></template>
        </ElTableColumn>
        <ElTableColumn align="center" label="有效时长" width="90">
          <template #default="{ row }">{{ formatSeconds(row.effectiveDuration) }}</template>
        </ElTableColumn>
        <ElTableColumn
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="完课时间"
          prop="finishTime"
          width="170"
        />
      </ElTable>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="getList"
      />
    </div>
  </Dialog>

  <!-- 详情弹窗：课时学习明细 -->
  <LessonRecordDialog ref="recordDialogRef" @success="handleRecordSuccess" />
</template>
