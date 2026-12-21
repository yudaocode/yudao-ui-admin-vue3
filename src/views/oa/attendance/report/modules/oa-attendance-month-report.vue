<script setup lang="ts">
import type { OaAttendanceMonthReportRespVO } from '@/api/oa/attendance'
import type { FormInstance } from 'element-plus'
import dayjs from 'dayjs'

import { formatDate } from '@/utils/date'
import { getAttendanceMonthReport } from '@/api/oa/attendance'
import { UserDialogSelect } from '@/views/system/user/components'

defineOptions({ name: 'OaAttendanceMonthReport' })

const loading = ref(true)
const list = ref<OaAttendanceMonthReportRespVO[]>([])
const queryParams = reactive({
  month: formatDate(new Date(), 'YYYY-MM'),
  userId: undefined as number | undefined
})
const queryFormRef = ref<FormInstance>()

/** 查询考勤月报 */
async function handleRefresh() {
  loading.value = true
  try {
    // 转换月份为后端需要的年份和月份
    const monthDate = dayjs(queryParams.month)
    list.value = await getAttendanceMonthReport({
      year: monthDate.year(),
      month: monthDate.month() + 1,
      userId: queryParams.userId
    })
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="月份" prop="month">
        <ElDatePicker
          v-model="queryParams.month"
          type="month"
          value-format="YYYY-MM"
          placeholder="请选择月份"
          :clearable="false"
          class="!w-220px"
        />
      </ElFormItem>
      <ElFormItem label="员工" prop="userId">
        <UserDialogSelect v-model="queryParams.userId" class="!w-220px" />
      </ElFormItem>
      <ElFormItem>
        <ElButton type="primary" @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 月报列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="员工" prop="userName" align="center" min-width="120" />
      <ElTableColumn label="部门" prop="deptName" align="center" min-width="120" />
      <ElTableColumn label="上班打卡" prop="clockInCount" align="center" width="110" />
      <ElTableColumn label="下班打卡" prop="clockOutCount" align="center" width="110" />
      <ElTableColumn label="正常次数" prop="normalCount" align="center" width="100" />
      <ElTableColumn label="迟到次数" prop="lateCount" align="center" width="100" />
      <ElTableColumn label="早退次数" prop="earlyCount" align="center" width="100" />
      <ElTableColumn label="请假天数" prop="leaveDays" align="center" width="100" />
      <ElTableColumn label="出差天数" prop="travelDays" align="center" width="100" />
      <ElTableColumn label="旷工天数" prop="absentDays" align="center" min-width="150" />
    </ElTable>
  </ContentWrap>
</template>
