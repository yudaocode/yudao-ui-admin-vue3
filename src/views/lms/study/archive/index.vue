<!-- 学习档案页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsEnrollmentPageReqVO, LmsEnrollmentRespVO } from '@/api/lms/study/enrollment'

import { issueCertificate } from '@/api/lms/certificate/record'
import {
  exportEnrollment,
  getEnrollmentPage,
  resetEnrollments,
  withdrawEnrollment
} from '@/api/lms/study/enrollment'
import { DICT_TYPE, LmsCertificateSourceTypeEnum, LmsEnrollmentStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter, DEFAULT_TIME_RANGE, formatSeconds } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'
import { CourseSelect } from '@/views/lms/course/components'
import { AssignCourseForm, EnrollmentFunnelPanel } from '@/views/lms/study/components'
import { DeptSelect } from '@/views/system/dept/components'

import DeadlineForm from './modules/deadline-form.vue'
import DeptMatrixTab from './modules/dept-matrix-tab.vue'
import LessonRecordDialog from './modules/lesson-record-dialog.vue'
import LessonRecordTab from './modules/lesson-record-tab.vue'
import UserSummaryDialog from './modules/user-summary-dialog.vue'

defineOptions({ name: 'LmsStudyArchive' })

const message = useMessage()
const route = useRoute()

const activeTab = ref('enrollment') // 当前标签页：enrollment 选课记录，lesson 观看明细，matrix 进度矩阵，funnel 完课漏斗
const funnelCourseId = ref<number>() // 完课漏斗的初始课程，来自路由
const funnelPlanId = ref<number>() // 完课漏斗的初始培训计划，来自路由
const loading = ref(true)
const exportLoading = ref(false)
const total = ref(0)
const list = ref<LmsEnrollmentRespVO[]>([])
const checkedRows = ref<LmsEnrollmentRespVO[]>([]) // 勾选的选课记录，用于批量重置
const queryParams = reactive<LmsEnrollmentPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  nickname: undefined,
  deptId: undefined,
  courseId: undefined,
  status: undefined,
  createTime: undefined,
  finishTime: undefined
})
const queryFormRef = ref<FormInstance>()
const recordDialogRef = ref<InstanceType<typeof LessonRecordDialog>>()
const userSummaryRef = ref<InstanceType<typeof UserSummaryDialog>>()
const lessonTabRef = ref<InstanceType<typeof LessonRecordTab>>()
const matrixTabRef = ref<InstanceType<typeof DeptMatrixTab>>()
const funnelTabRef = ref<InstanceType<typeof EnrollmentFunnelPanel>>()
const assignFormRef = ref<InstanceType<typeof AssignCourseForm>>()
const deadlineFormRef = ref<InstanceType<typeof DeadlineForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getEnrollmentPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 查看学习明细 */
function handleDetail(row: LmsEnrollmentRespVO) {
  recordDialogRef.value?.open(row)
}

/** 查看学员学习总览 */
function handleUserSummary(userId: number) {
  userSummaryRef.value?.open(userId)
}

/** 学员总览中核销课时后，刷新各标签页的列表 */
async function handleSummarySuccess() {
  await Promise.all([
    handleRefresh(),
    lessonTabRef.value?.handleRefresh(),
    matrixTabRef.value?.handleRefresh(),
    funnelTabRef.value?.handleRefresh()
  ])
}

/** 课时学习明细中核销或重置后，刷新选课记录、进度矩阵与完课漏斗 */
async function handleRecordSuccess() {
  await Promise.all([
    handleRefresh(),
    matrixTabRef.value?.handleRefresh(),
    funnelTabRef.value?.handleRefresh()
  ])
}

/** 修改截止时间后，刷新选课记录与完课漏斗 */
async function handleDeadlineSuccess() {
  await Promise.all([handleRefresh(), funnelTabRef.value?.handleRefresh()])
}

/** 指派学员，默认带上当前筛选的课程 */
function handleAssign() {
  assignFormRef.value?.open(queryParams.courseId)
}

/** 修改学习截止时间 */
function handleDeadline(row: LmsEnrollmentRespVO) {
  deadlineFormRef.value?.open(row)
}

/** 重置学习记录；不传记录时重置勾选的记录 */
async function handleRecordReset(row?: LmsEnrollmentRespVO) {
  const ids = row ? [row.id] : checkedRows.value.map((item) => item.id)
  const content = row
    ? `确认重置“${row.nickname}”的课程“${row.courseName}”学习记录？`
    : `确认重置选中的 ${ids.length} 条学习记录？`
  try {
    await message.confirm(`${content}重置后学习进度、课时记录与作业记录将被清空，学员可重新学习`)
  } catch {
    return
  }
  const count = await resetEnrollments(ids)
  message.success(`已重置 ${count} 条学习记录`)
  await handleRefresh()
}

/** 退课，仅支持自主选课 */
async function handleWithdraw(row: LmsEnrollmentRespVO) {
  try {
    await message.confirm(`确认为“${row.nickname}”退选课程“${row.courseName}”？`)
  } catch {
    return
  }
  await withdrawEnrollment(row.id)
  message.success('退课成功')
  await handleRefresh()
}

/** 导出学习档案 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    const data = await exportEnrollment(queryParams)
    download.excel(data, '学习档案.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 补发课程证书 */
async function handleIssue(row: LmsEnrollmentRespVO) {
  try {
    await message.confirm(`确认为“${row.nickname}”补发课程“${row.courseName}”的证书？`)
  } catch {
    return
  }
  await issueCertificate({ sourceType: LmsCertificateSourceTypeEnum.COURSE, sourceId: row.id })
  message.success('补发成功')
}

/** 路由要求打开完课漏斗时，切到漏斗标签页并按路由中的课程、计划筛选；返回是否已处理 */
function applyFunnelRoute() {
  if (route.query.tab !== 'funnel') {
    return false
  }
  funnelCourseId.value = parseId(route.query.courseId)
  funnelPlanId.value = parseId(route.query.planId)
  activeTab.value = 'funnel'
  // 漏斗标签页已渲染时直接切换筛选；首次渲染时由初始课程、计划查询
  funnelTabRef.value?.setScope(funnelCourseId.value, funnelPlanId.value)
  return true
}

/** 从课程列表直达时，按路由中的课程筛选选课记录或打开完课漏斗；缓存页面离开时路由变化不处理 */
async function handleRouteQuery() {
  if (route.name !== 'LmsStudyArchive' || applyFunnelRoute()) {
    return
  }
  const courseId = parseId(route.query.courseId)
  if (!courseId) {
    return
  }
  queryParams.courseId = courseId
  activeTab.value = 'enrollment'
  await handleQuery()
}

/** 路由中的标签页、课程或计划变化时，重新筛选 */
watch(
  [() => route.query.tab, () => route.query.courseId, () => route.query.planId],
  handleRouteQuery
)

/** 初始化 */
onMounted(async () => {
  if (!applyFunnelRoute()) {
    queryParams.courseId = parseId(route.query.courseId)
  }
  await handleQuery()
})
</script>

<template>
  <ContentWrap>
    <ElTabs v-model="activeTab">
      <!-- 选课记录 -->
      <ElTabPane label="选课记录" name="enrollment">
        <!-- 搜索 -->
        <ElForm ref="queryFormRef" :inline="true" :model="queryParams" label-width="68px">
          <ElFormItem label="学员姓名" prop="nickname">
            <ElInput
              v-model="queryParams.nickname"
              class="!w-240px"
              clearable
              placeholder="请输入学员姓名"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="部门" prop="deptId">
            <DeptSelect v-model="queryParams.deptId" class="!w-240px" />
          </ElFormItem>
          <ElFormItem v-if="checkPermi(['lms:course:query'])" label="课程" prop="courseId">
            <CourseSelect v-model="queryParams.courseId" class="!w-240px" />
          </ElFormItem>
          <ElFormItem label="学习状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              class="!w-240px"
              clearable
              placeholder="请选择学习状态"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.LMS_ENROLLMENT_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="选课时间" prop="createTime">
            <ElDatePicker
              v-model="queryParams.createTime"
              :default-time="DEFAULT_TIME_RANGE"
              class="!w-240px"
              end-placeholder="结束日期"
              start-placeholder="开始日期"
              type="daterange"
              value-format="YYYY-MM-DD HH:mm:ss"
            />
          </ElFormItem>
          <ElFormItem label="完课时间" prop="finishTime">
            <ElDatePicker
              v-model="queryParams.finishTime"
              :default-time="DEFAULT_TIME_RANGE"
              class="!w-240px"
              end-placeholder="结束日期"
              start-placeholder="开始日期"
              type="daterange"
              value-format="YYYY-MM-DD HH:mm:ss"
            />
          </ElFormItem>
          <ElFormItem>
            <ElButton @click="handleQuery">
              <Icon class="mr-5px" icon="ep:search" />
              搜索
            </ElButton>
            <ElButton @click="handleReset">
              <Icon class="mr-5px" icon="ep:refresh" />
              重置
            </ElButton>
            <ElButton
              v-hasPermi="['lms:study-archive:export']"
              :loading="exportLoading"
              plain
              type="success"
              @click="handleExport"
            >
              <Icon class="mr-5px" icon="ep:download" />
              导出
            </ElButton>
            <ElButton
              v-hasPermi="['lms:study-archive:update']"
              data-testid="lms-archive-assign-btn"
              plain
              type="primary"
              @click="handleAssign"
            >
              <Icon class="mr-5px" icon="ep:user" />
              指派学员
            </ElButton>
            <ElButton
              v-hasPermi="['lms:study-archive:update']"
              :disabled="!checkedRows.length"
              data-testid="lms-archive-batch-reset-btn"
              plain
              type="warning"
              @click="handleRecordReset()"
            >
              <Icon class="mr-5px" icon="ep:refresh-left" />
              批量重置
            </ElButton>
          </ElFormItem>
        </ElForm>

        <!-- 列表 -->
        <ElTable
          v-loading="loading"
          :data="list"
          @selection-change="(rows) => (checkedRows = rows)"
        >
          <ElTableColumn
            :selectable="(row) => row.status !== LmsEnrollmentStatusEnum.WITHDRAWN"
            type="selection"
            width="45"
          />
          <ElTableColumn label="学员" min-width="100">
            <template #default="{ row }">
              <ElLink
                v-if="row.userId"
                type="primary"
                underline="never"
                @click="handleUserSummary(row.userId)"
              >
                {{ row.nickname }}
              </ElLink>
              <span v-else>{{ row.nickname }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="部门" min-width="110" prop="deptName" />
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
          <ElTableColumn label="来源" min-width="140" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.planId ? row.planName || '培训计划' : '自主选课' }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="状态" width="90">
            <template #default="{ row }">
              <DictTag :type="DICT_TYPE.LMS_ENROLLMENT_STATUS" :value="row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="进度" min-width="140">
            <template #default="{ row }"><ElProgress :percentage="row.progress" /></template>
          </ElTableColumn>
          <ElTableColumn align="center" label="完成课时" width="90">
            <template #default="{ row }">
              <span v-if="row.lessonCount != null">
                {{ row.finishedLessonCount }} / {{ row.lessonCount }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="有效时长" width="100">
            <template #default="{ row }">
              {{ row.effectiveDuration != null ? formatSeconds(row.effectiveDuration) : '' }}
            </template>
          </ElTableColumn>
          <ElTableColumn
            :formatter="dateTimeColumnFormatter"
            align="center"
            label="最近学习"
            prop="lastStudyTime"
            width="170"
          />
          <ElTableColumn
            :formatter="dateTimeColumnFormatter"
            align="center"
            label="完课时间"
            prop="finishTime"
            width="170"
          />
          <ElTableColumn
            :formatter="dateTimeColumnFormatter"
            align="center"
            label="截止时间"
            prop="deadline"
            width="170"
          />
          <ElTableColumn align="center" fixed="right" label="操作" width="190">
            <template #default="{ row }">
              <template v-if="row.status !== LmsEnrollmentStatusEnum.WITHDRAWN">
                <template v-if="row.status !== LmsEnrollmentStatusEnum.FINISHED">
                  <ElButton
                    v-hasPermi="['lms:study-archive:update']"
                    link
                    type="primary"
                    @click="handleDeadline(row)"
                  >
                    延期
                  </ElButton>
                  <ElButton
                    v-if="!row.planId"
                    v-hasPermi="['lms:study-archive:update']"
                    link
                    type="danger"
                    @click="handleWithdraw(row)"
                  >
                    退课
                  </ElButton>
                </template>
                <ElButton
                  v-hasPermi="['lms:study-archive:update']"
                  link
                  type="warning"
                  @click="handleRecordReset(row)"
                >
                  重置
                </ElButton>
                <ElButton
                  v-if="row.status === LmsEnrollmentStatusEnum.FINISHED"
                  v-hasPermi="['lms:certificate:issue']"
                  link
                  type="primary"
                  @click="handleIssue(row)"
                >
                  补发证书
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
      </ElTabPane>
      <!-- 课时观看明细 -->
      <ElTabPane label="课时观看明细" lazy name="lesson">
        <LessonRecordTab ref="lessonTabRef" @user-summary="handleUserSummary" />
      </ElTabPane>
      <!-- 部门进度矩阵 -->
      <ElTabPane label="部门进度矩阵" lazy name="matrix">
        <DeptMatrixTab
          ref="matrixTabRef"
          @lesson-detail="handleDetail"
          @user-summary="handleUserSummary"
        />
      </ElTabPane>
      <!-- 完课漏斗与风险 -->
      <ElTabPane label="完课漏斗与风险" lazy name="funnel">
        <EnrollmentFunnelPanel
          ref="funnelTabRef"
          :initial-course-id="funnelCourseId"
          :initial-plan-id="funnelPlanId"
          @deadline="handleDeadline"
          @lesson-detail="handleDetail"
          @user-summary="handleUserSummary"
        />
      </ElTabPane>
    </ElTabs>
  </ContentWrap>

  <!-- 详情弹窗：课时学习明细 -->
  <LessonRecordDialog ref="recordDialogRef" @success="handleRecordSuccess" />
  <!-- 详情弹窗：学员学习总览 -->
  <UserSummaryDialog ref="userSummaryRef" @success="handleSummarySuccess" />
  <!-- 表单弹窗：指派学员 -->
  <AssignCourseForm ref="assignFormRef" @success="handleRefresh" />
  <!-- 表单弹窗：修改学习截止时间 -->
  <DeadlineForm ref="deadlineFormRef" @success="handleDeadlineSuccess" />
</template>
