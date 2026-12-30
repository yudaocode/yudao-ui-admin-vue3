<!-- 学习档案：部门学员 × 课程学习进度矩阵 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  LmsEnrollmentMatrixCourseVO,
  LmsEnrollmentMatrixPageReqVO,
  LmsEnrollmentMatrixRowVO,
  LmsEnrollmentRespVO
} from '@/api/lms/study/enrollment'

import { exportEnrollmentMatrix, getEnrollmentMatrixPage } from '@/api/lms/study/enrollment'
import { LmsCourseStatusEnum, LmsEnrollmentStatusEnum } from '@/utils/constants'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { CourseSelect } from '@/views/lms/course/components'
import { DeptSelect } from '@/views/system/dept/components'

defineOptions({ name: 'LmsDeptMatrixTab' })
const emit = defineEmits<{
  'lesson-detail': [row: LmsEnrollmentRespVO] // 查看课时学习明细
  'user-summary': [userId: number] // 查看学员学习总览
}>()

const message = useMessage()

const loading = ref(true)
const exportLoading = ref(false)
const total = ref(0)
const courses = ref<LmsEnrollmentMatrixCourseVO[]>([]) // 矩阵的课程列
const list = ref<LmsEnrollmentMatrixRowVO[]>([]) // 矩阵的学员行
const queryParams = reactive<LmsEnrollmentMatrixPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  deptId: undefined,
  nickname: undefined,
  courseIds: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getEnrollmentMatrixPage(queryParams)
    courses.value = data.courses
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

/** 导出学习进度矩阵 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    const data = await exportEnrollmentMatrix(queryParams)
    download.excel(data, '部门学习进度矩阵.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 已完课的进度条显示为成功状态 */
function getProgressStatus(status: number) {
  return status === LmsEnrollmentStatusEnum.FINISHED ? 'success' : undefined
}

/** 查看学员学习总览 */
function handleUserSummary(userId: number) {
  emit('user-summary', userId)
}

/** 查看学员在该课程的课时学习明细 */
function handleDetail(row: LmsEnrollmentMatrixRowVO, course: LmsEnrollmentMatrixCourseVO) {
  const cell = row.courseProgressMap?.[course.id]
  if (!cell || !checkPermi(['lms:study-archive:query'])) {
    return
  }
  emit('lesson-detail', {
    id: cell.enrollmentId,
    userId: row.userId,
    nickname: row.nickname,
    deptName: row.deptName,
    courseId: course.id,
    courseName: course.name,
    status: cell.status,
    progress: cell.progress,
    finishedLessonCount: cell.finishedLessonCount,
    lessonCount: cell.lessonCount
  } as LmsEnrollmentRespVO)
}

/** 初始化 */
onMounted(handleQuery)

/** 供父组件刷新列表 */
defineExpose({ handleRefresh })
</script>

<template>
  <div data-testid="lms-archive-matrix-tab">
    <!-- 搜索 -->
    <ElForm ref="queryFormRef" :inline="true" :model="queryParams" label-width="68px">
      <ElFormItem label="部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="学员姓名" prop="nickname">
        <ElInput
          v-model="queryParams.nickname"
          class="!w-240px"
          clearable
          placeholder="请输入学员姓名"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem v-if="checkPermi(['lms:course:query'])" label="课程" prop="courseIds">
        <CourseSelect
          v-model="queryParams.courseIds"
          :status="LmsCourseStatusEnum.PUBLISHED"
          class="!w-300px"
          multiple
          placeholder="默认展示热门前 10 门已发布课程"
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
          data-testid="lms-matrix-export-btn"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出矩阵
        </ElButton>
      </ElFormItem>
    </ElForm>

    <!-- 矩阵 -->
    <ElTable v-loading="loading" :data="list" border data-testid="lms-matrix-table">
      <ElTableColumn fixed="left" label="学员" min-width="110">
        <template #default="{ row }">
          <ElLink type="primary" underline="never" @click="handleUserSummary(row.userId)">
            {{ row.nickname }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="left" label="部门" min-width="110" prop="deptName" />
      <ElTableColumn align="center" fixed="left" label="完课汇总" width="130">
        <template #default="{ row }">
          <div>已完 {{ row.finishedCourseCount }} / {{ row.enrolledCourseCount }}</div>
          <div class="text-12px text-[var(--el-text-color-secondary)]">
            平均进度 {{ row.avgProgress }}%
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn v-for="course in courses" :key="course.id" align="center" min-width="160">
        <template #header>
          <div :title="course.name" class="truncate">{{ course.name }}</div>
          <div class="text-12px font-normal text-[var(--el-text-color-secondary)]">
            {{ course.lessonCount }} 课时
          </div>
        </template>
        <template #default="{ row }">
          <div
            v-if="row.courseProgressMap?.[course.id]"
            :class="{ 'cursor-pointer': checkPermi(['lms:study-archive:query']) }"
            @click="handleDetail(row, course)"
          >
            <ElProgress
              :percentage="row.courseProgressMap[course.id].progress"
              :status="getProgressStatus(row.courseProgressMap[course.id].status)"
              :stroke-width="6"
            />
            <div class="text-12px text-[var(--el-text-color-secondary)]">
              {{ row.courseProgressMap[course.id].finishedLessonCount }} /
              {{ course.lessonCount }} 课时
            </div>
          </div>
          <span v-else class="text-12px text-[var(--el-text-color-placeholder)]">未选课</span>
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
  </div>
</template>
