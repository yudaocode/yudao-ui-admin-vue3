<!-- 我的学分页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsPortalCreditSummaryRespVO } from '@/api/lms/portal/credit'

import { getMyCreditSummary } from '@/api/lms/portal/credit'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'LmsPortalCredit' })

const YEAR_COUNT = 5 // 可查询的最近年数

const loading = ref(false)
const currentYear = new Date().getFullYear()
const queryParams = reactive<{ creditYear: number }>({
  creditYear: currentYear // 学分年度
})
const queryFormRef = ref<FormInstance>()
const summary = ref<LmsPortalCreditSummaryRespVO>()

/** 查询年度学分 */
async function handleQuery() {
  loading.value = true
  try {
    summary.value = await getMyCreditSummary(queryParams.creditYear)
  } finally {
    loading.value = false
  }
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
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
      <ElFormItem label="学分年度" prop="creditYear">
        <ElSelect v-model="queryParams.creditYear" class="!w-240px" placeholder="请选择学分年度">
          <ElOption
            v-for="index in YEAR_COUNT"
            :key="index"
            :label="`${currentYear - index + 1} 年`"
            :value="currentYear - index + 1"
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
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap data-testid="lms-my-credit-summary" title="我的年度学分">
    <div v-loading="loading">
      <div class="mb-16px">
        已获得 <b class="text-20px">{{ summary?.totalCredit ?? 0 }}</b> 学分
      </div>
      <ElTable :data="summary?.records ?? []" empty-text="本年度暂无学分记录">
        <ElTableColumn align="center" label="类型" width="100">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.LMS_CREDIT_BIZ_TYPE" :value="row.bizType" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="课程" min-width="180" prop="courseName" show-overflow-tooltip />
        <ElTableColumn align="center" label="学分" prop="credit" width="90" />
        <ElTableColumn
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="获得时间"
          prop="gainTime"
          width="170"
        />
        <ElTableColumn label="说明" min-width="160" prop="remark" show-overflow-tooltip />
      </ElTable>
    </div>
  </ContentWrap>
</template>
