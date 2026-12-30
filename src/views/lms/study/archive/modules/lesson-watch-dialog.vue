<!-- 单课时观看明细弹窗：按课时反查全员的学习记录 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsLessonRecordPageReqVO, LmsLessonRecordRespVO } from '@/api/lms/study/lesson-record'

import { getLessonRecordPage } from '@/api/lms/study/lesson-record'
import { LmsLessonFinishedOptions } from '@/utils/constants'
import { dateTimeColumnFormatter, formatSeconds } from '@/utils/date'
import { DeptSelect } from '@/views/system/dept/components'

import LessonVerifyForm from './lesson-verify-form.vue'

defineOptions({ name: 'LmsLessonWatchDialog' })
const emit = defineEmits<{ success: [] }>()

/** 查看观看明细的课时 */
interface WatchLesson {
  courseId: number // 课程编号
  lessonId: number // 课时编号
  lessonName: string // 课时名称
  courseName?: string // 课程名称
}

const dialogVisible = ref(false)
const lesson = ref<WatchLesson>() // 当前查看的课时
const title = computed(() => {
  const courseName = lesson.value?.courseName ? `《${lesson.value.courseName}》` : ''
  return `观看记录 - ${courseName}${lesson.value?.lessonName ?? ''}`
})
const loading = ref(false)
const total = ref(0)
const list = ref<LmsLessonRecordRespVO[]>([])
const queryParams = reactive<LmsLessonRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  courseId: undefined,
  lessonId: undefined,
  nickname: undefined,
  deptId: undefined,
  finished: undefined
})
const queryFormRef = ref<FormInstance>()
const verifyFormRef = ref<InstanceType<typeof LessonVerifyForm>>()

/** 打开课时的观看明细 */
async function open(data: WatchLesson) {
  lesson.value = data
  queryParams.courseId = data.courseId
  queryParams.lessonId = data.lessonId
  queryParams.nickname = undefined
  queryParams.deptId = undefined
  queryParams.finished = undefined
  list.value = []
  total.value = 0
  dialogVisible.value = true
  await handleQuery()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getLessonRecordPage(queryParams)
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

/** 人工核销 */
function handleVerify(row: LmsLessonRecordRespVO) {
  verifyFormRef.value?.open(row.enrollmentId!, row.lessonId)
}

/** 核销成功 */
async function handleVerifySuccess() {
  await handleRefresh()
  emit('success')
}

/** 供父组件打开单课时观看明细弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="65vh" scroll width="1080">
    <div data-testid="lms-lesson-watch-dialog">
      <!-- 搜索 -->
      <ElForm
        ref="queryFormRef"
        :inline="true"
        :model="queryParams"
        class="-mb-15px"
        label-width="68px"
      >
        <ElFormItem label="学员姓名" prop="nickname">
          <ElInput
            v-model="queryParams.nickname"
            class="!w-180px"
            clearable
            placeholder="请输入学员姓名"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem label="部门" prop="deptId">
          <DeptSelect v-model="queryParams.deptId" class="!w-180px" />
        </ElFormItem>
        <ElFormItem label="完成状态" prop="finished">
          <ElSelect
            v-model="queryParams.finished"
            class="!w-140px"
            clearable
            placeholder="全部"
            @change="handleQuery"
          >
            <ElOption
              v-for="item in LmsLessonFinishedOptions"
              :key="item.label"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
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
        </ElFormItem>
      </ElForm>
      <!-- 列表 -->
      <ElTable v-loading="loading" :data="list" class="mt-16px">
        <ElTableColumn label="学员" min-width="100" prop="nickname" />
        <ElTableColumn align="center" label="部门" min-width="110" prop="deptName" />
        <ElTableColumn label="来源" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.planId ? row.planName || '培训计划' : '自主选课' }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="进度" min-width="130">
          <template #default="{ row }"><ElProgress :percentage="row.progress" /></template>
        </ElTableColumn>
        <ElTableColumn align="center" label="有效时长" width="90">
          <template #default="{ row }">{{ formatSeconds(row.effectiveDuration) }}</template>
        </ElTableColumn>
        <ElTableColumn align="center" label="状态" width="80">
          <template #default="{ row }">
            <ElTag :type="row.finished ? 'success' : 'info'" size="small">
              {{ row.finished ? '已完成' : '未完成' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="完成时间"
          prop="finishTime"
          width="170"
        />
        <ElTableColumn
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="最近学习"
          prop="lastHeartbeatTime"
          width="170"
        />
        <ElTableColumn align="center" fixed="right" label="操作" width="80">
          <template #default="{ row }">
            <ElButton
              v-if="!row.finished && row.enrollmentId"
              v-hasPermi="['lms:study-archive:verify']"
              link
              type="primary"
              @click="handleVerify(row)"
            >
              核销
            </ElButton>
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
  </Dialog>

  <!-- 表单弹窗：人工核销 -->
  <LessonVerifyForm ref="verifyFormRef" @success="handleVerifySuccess" />
</template>
