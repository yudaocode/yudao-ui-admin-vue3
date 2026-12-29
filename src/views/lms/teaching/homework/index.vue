<!-- 作业批改列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsHomeworkRespVO, LmsTeachingHomeworkPageReqVO } from '@/api/lms/teaching/homework'

import { getTeachingHomeworkPage } from '@/api/lms/teaching/homework'
import { DICT_TYPE, LmsHomeworkLatestOptions, LmsHomeworkStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter, DEFAULT_TIME_RANGE } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import { CourseSelect } from '@/views/lms/course/components'

import HomeworkGradeForm from './modules/grade-form.vue'

defineOptions({ name: 'LmsTeachingHomework' })

const loading = ref(true)
const total = ref(0)
const list = ref<LmsHomeworkRespVO[]>([])
const queryParams = reactive<LmsTeachingHomeworkPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  queryAll: false,
  courseId: undefined,
  status: LmsHomeworkStatusEnum.PENDING,
  latest: true,
  submitTime: undefined
})
const queryFormRef = ref<FormInstance>()
const gradeFormRef = ref<InstanceType<typeof HomeworkGradeForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTeachingHomeworkPage(queryParams)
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

/** 切换查看全部与只看本人 */
async function handleToggleQueryAll() {
  queryParams.queryAll = !queryParams.queryAll
  await handleQuery()
}

/** 是否可以批改：仅最新一轮的待批改作业 */
function canGrade(row: LmsHomeworkRespVO) {
  return (
    row.latest &&
    row.status === LmsHomeworkStatusEnum.PENDING &&
    checkPermi(['lms:teaching-homework:grade'])
  )
}

/** 查看作业详情 */
function handleView(row: LmsHomeworkRespVO) {
  gradeFormRef.value?.open(row.id, false)
}

/** 批改作业 */
function handleGrade(row: LmsHomeworkRespVO) {
  gradeFormRef.value?.open(row.id, true)
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem v-if="checkPermi(['lms:course:query'])" label="课程" prop="courseId">
        <CourseSelect v-model="queryParams.courseId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="批改状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择批改状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.LMS_HOMEWORK_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="提交轮次" prop="latest">
        <ElSelect v-model="queryParams.latest" class="!w-240px" placeholder="请选择提交轮次">
          <ElOption
            v-for="item in LmsHomeworkLatestOptions"
            :key="item.label"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="提交时间" prop="submitTime">
        <ElDatePicker
          v-model="queryParams.submitTime"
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
          v-hasPermi="['lms:teaching-homework:query-all']"
          :type="queryParams.queryAll ? 'primary' : 'default'"
          data-testid="lms-thw-query-all"
          @click="handleToggleQueryAll"
        >
          <Icon class="mr-5px" icon="ep:view" />
          {{ queryParams.queryAll ? '只看本人' : '查看全部' }}
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap data-testid="lms-thw-table">
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="学员" min-width="100" prop="nickname" />
      <ElTableColumn align="center" label="部门" min-width="110" prop="deptName" />
      <ElTableColumn label="课程" min-width="160" prop="courseName" show-overflow-tooltip />
      <ElTableColumn label="作业" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">
          <ElLink
            v-if="checkPermi(['lms:teaching-homework:query'])"
            type="primary"
            underline="never"
            @click="handleView(row)"
          >
            {{ row.lessonName }}
          </ElLink>
          <span v-else>{{ row.lessonName }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="轮次" width="90">
        <template #default="{ row }">第 {{ row.attemptIndex }} 次</template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="提交时间"
        prop="submitTime"
        width="170"
      />
      <ElTableColumn align="center" label="状态" width="90">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.LMS_HOMEWORK_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="得分" prop="score" width="70" />
      <ElTableColumn align="center" label="批改人" prop="graderNickname" width="100" />
      <ElTableColumn align="center" fixed="right" label="操作" width="90">
        <template #default="{ row }">
          <ElButton v-if="canGrade(row)" link type="primary" @click="handleGrade(row)">
            批改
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
  </ContentWrap>

  <!-- 表单弹窗：批改作业 -->
  <HomeworkGradeForm ref="gradeFormRef" @success="handleRefresh" />
</template>
