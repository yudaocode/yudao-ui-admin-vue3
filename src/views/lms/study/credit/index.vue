<!-- 学分记录页：个人年度汇总与学分流水 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  LmsCreditRecordPageReqVO,
  LmsCreditRecordRespVO,
  LmsCreditSummaryPageReqVO,
  LmsCreditSummaryRespVO
} from '@/api/lms/study/credit-record'

import {
  exportCreditSummary,
  getCreditRecordPage,
  getCreditSummaryPage
} from '@/api/lms/study/credit-record'
import { DICT_TYPE, LmsCreditViewOptions } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import download from '@/utils/download'
import { DeptSelect } from '@/views/system/dept/components'

import CreditForm from './modules/form.vue'

defineOptions({ name: 'LmsStudyCredit' })

const message = useMessage()

const viewMode = ref<'record' | 'user'>('user') // 当前视图：个人汇总、学分流水
const loading = ref(true)
const exportLoading = ref(false)
const total = ref(0)
const summaryList = ref<LmsCreditSummaryRespVO[]>([])
const recordList = ref<LmsCreditRecordRespVO[]>([])
const queryParams = reactive<LmsCreditSummaryPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  creditYear: new Date().getFullYear(),
  nickname: undefined,
  deptId: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof CreditForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    if (viewMode.value === 'record') {
      const params: LmsCreditRecordPageReqVO = {
        pageNo: queryParams.pageNo,
        pageSize: queryParams.pageSize,
        creditYear: queryParams.creditYear,
        nickname: queryParams.nickname,
        deptId: queryParams.deptId
      }
      const data = await getCreditRecordPage(params)
      recordList.value = data.list
      total.value = data.total
    } else {
      const data = await getCreditSummaryPage(queryParams)
      summaryList.value = data.list
      total.value = data.total
    }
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

/** 调整学分 */
function handleForm() {
  formRef.value?.open()
}

/** 导出个人汇总 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    const data = await exportCreditSummary(queryParams)
    download.excel(data, `${queryParams.creditYear}年度学分汇总.xls`)
  } finally {
    exportLoading.value = false
  }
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
      <ElFormItem label="归属年度" prop="creditYear">
        <ElInputNumber
          v-model="queryParams.creditYear"
          :max="2100"
          :min="2000"
          :precision="0"
          :value-on-clear="new Date().getFullYear()"
          class="!w-240px"
          controls-position="right"
        />
      </ElFormItem>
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
          v-hasPermi="['lms:credit-record:create']"
          plain
          type="primary"
          @click="handleForm"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          调整学分
        </ElButton>
        <ElButton
          v-if="viewMode === 'user'"
          v-hasPermi="['lms:credit-record:export']"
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
    <ElRadioGroup v-model="viewMode" class="mb-16px" @change="handleQuery">
      <ElRadioButton v-for="item in LmsCreditViewOptions" :key="item.value" :value="item.value">
        {{ item.label }}
      </ElRadioButton>
    </ElRadioGroup>
    <ElTable v-if="viewMode === 'user'" v-loading="loading" :data="summaryList">
      <ElTableColumn label="学员" min-width="100" prop="nickname" />
      <ElTableColumn label="部门" min-width="140" prop="deptName" />
      <ElTableColumn align="center" label="年度学分" min-width="100" prop="totalCredit" />
    </ElTable>
    <ElTable v-else v-loading="loading" :data="recordList">
      <ElTableColumn label="学员" min-width="100" prop="nickname" />
      <ElTableColumn align="center" label="部门" min-width="110" prop="deptName" />
      <ElTableColumn align="center" label="类型" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.LMS_CREDIT_BIZ_TYPE" :value="row.bizType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="课程" min-width="160" prop="courseName" show-overflow-tooltip />
      <ElTableColumn align="center" label="学分" prop="credit" width="80" />
      <ElTableColumn align="center" label="归属年度" prop="creditYear" width="90" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="获得时间"
        prop="gainTime"
        width="170"
      />
      <ElTableColumn label="说明" min-width="140" prop="remark" show-overflow-tooltip />
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：调整学分 -->
  <CreditForm ref="formRef" @success="handleRefresh" />
</template>
