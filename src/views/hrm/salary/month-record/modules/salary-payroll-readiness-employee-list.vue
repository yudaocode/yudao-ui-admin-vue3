<!-- 核算准备员工列表 -->
<script lang="ts" setup>
import type { SalaryPayrollReadinessEmployeeVO } from '@/api/hrm/salary/month-record'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'HrmSalaryPayrollReadinessEmployeeList' })

defineProps<{
  list?: SalaryPayrollReadinessEmployeeVO[]
}>()
</script>

<template>
  <ElTable :data="list || []" max-height="480">
    <ElTableColumn label="员工姓名" min-width="130" prop="employeeName" />
    <ElTableColumn label="工号" prop="jobNumber" width="120" />
    <ElTableColumn label="部门" min-width="130" prop="deptName" />
    <ElTableColumn label="岗位" min-width="130" prop="postName" />
    <ElTableColumn align="center" label="员工状态" width="100">
      <template #default="scope">
        <dict-tag
          v-if="scope.row.status != null"
          :type="DICT_TYPE.HRM_EMPLOYEE_STATUS"
          :value="scope.row.status"
        />
      </template>
    </ElTableColumn>
    <ElTableColumn
      :formatter="dateTimeColumnFormatter"
      align="center"
      label="入职日期"
      prop="entryTime"
      width="110"
    />
  </ElTable>
</template>
