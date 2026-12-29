<!-- 学习档案页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsEnrollmentPageReqVO, LmsEnrollmentRespVO } from '@/api/lms/study/enrollment'

import { issueCertificate } from '@/api/lms/certificate/record'
import { exportEnrollment, getEnrollmentPage, withdrawEnrollment } from '@/api/lms/study/enrollment'
import { DICT_TYPE, LmsCertificateSourceTypeEnum, LmsEnrollmentStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter, DEFAULT_TIME_RANGE, formatSeconds } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { CourseSelect } from '@/views/lms/course/components'
import { DeptSelect } from '@/views/system/dept/components'

import LessonRecordDialog from './modules/lesson-record-dialog.vue'

defineOptions({ name: 'LmsStudyArchive' })

const message = useMessage()

const loading = ref(true)
const exportLoading = ref(false)
const total = ref(0)
const list = ref<LmsEnrollmentRespVO[]>([])
const queryParams = reactive<LmsEnrollmentPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  nickname: undefined,
  deptId: undefined,
  courseId: undefined,
  status: undefined,
  createTime: undefined
})
const queryFormRef = ref<FormInstance>()
const recordDialogRef = ref<InstanceType<typeof LessonRecordDialog>>()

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
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="学员" min-width="100" prop="nickname" />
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
      <ElTableColumn align="center" fixed="right" label="操作" width="130">
        <template #default="{ row }">
          <template v-if="row.status !== LmsEnrollmentStatusEnum.WITHDRAWN">
            <ElButton
              v-if="!row.planId && row.status !== LmsEnrollmentStatusEnum.FINISHED"
              v-hasPermi="['lms:study-archive:update']"
              link
              type="danger"
              @click="handleWithdraw(row)"
            >
              退课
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
  </ContentWrap>

  <!-- 详情弹窗：课时学习明细 -->
  <LessonRecordDialog ref="recordDialogRef" @success="handleRefresh" />
</template>
