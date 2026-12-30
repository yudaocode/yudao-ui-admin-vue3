<!-- 学习档案：课时观看明细 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsLessonRecordPageReqVO, LmsLessonRecordRespVO } from '@/api/lms/study/lesson-record'

import { getLessonRecordPage } from '@/api/lms/study/lesson-record'
import { DICT_TYPE, LmsLessonFinishedOptions } from '@/utils/constants'
import { dateTimeColumnFormatter, DEFAULT_TIME_RANGE, formatSeconds } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { CourseLessonSelect, CourseSelect } from '@/views/lms/course/components'
import { DeptSelect } from '@/views/system/dept/components'

import LessonVerifyForm from './lesson-verify-form.vue'

defineOptions({ name: 'LmsLessonRecordTab' })
const emit = defineEmits<{ 'user-summary': [userId: number] }>()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsLessonRecordRespVO[]>([])
const queryParams = reactive<LmsLessonRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  courseId: undefined,
  lessonId: undefined,
  nickname: undefined,
  deptId: undefined,
  finished: undefined,
  finishTime: undefined
})
const queryFormRef = ref<FormInstance>()
const verifyFormRef = ref<InstanceType<typeof LessonVerifyForm>>()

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

/** 查看学员学习总览 */
function handleUserSummary(userId: number) {
  emit('user-summary', userId)
}

/** 人工核销 */
function handleVerify(row: LmsLessonRecordRespVO) {
  verifyFormRef.value?.open(row.enrollmentId!, row.lessonId)
}

/** 初始化 */
onMounted(handleQuery)

/** 供父组件刷新列表 */
defineExpose({ handleRefresh })
</script>

<template>
  <div data-testid="lms-archive-lesson-tab">
    <!-- 搜索 -->
    <ElForm ref="queryFormRef" :inline="true" :model="queryParams" label-width="68px">
      <template v-if="checkPermi(['lms:course:query'])">
        <ElFormItem label="课程" prop="courseId">
          <CourseSelect v-model="queryParams.courseId" class="!w-240px" />
        </ElFormItem>
        <ElFormItem label="课时" prop="lessonId">
          <CourseLessonSelect
            v-model="queryParams.lessonId"
            :course-id="queryParams.courseId"
            class="!w-240px"
          />
        </ElFormItem>
      </template>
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
      <ElFormItem label="完成状态" prop="finished">
        <ElSelect
          v-model="queryParams.finished"
          class="!w-240px"
          clearable
          placeholder="请选择完成状态"
        >
          <ElOption
            v-for="item in LmsLessonFinishedOptions"
            :key="item.label"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="完成时间" prop="finishTime">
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
      </ElFormItem>
    </ElForm>

    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list">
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
      <ElTableColumn label="课程" min-width="150" prop="courseName" show-overflow-tooltip />
      <ElTableColumn label="课时" min-width="170" show-overflow-tooltip>
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.LMS_LESSON_TYPE" :value="row.type" class="mr-4px" />
          {{ row.lessonName }}
        </template>
      </ElTableColumn>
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

    <!-- 表单弹窗：人工核销 -->
    <LessonVerifyForm ref="verifyFormRef" @success="handleRefresh" />
  </div>
</template>
