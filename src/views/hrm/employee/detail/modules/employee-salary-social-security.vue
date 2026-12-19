<script lang="ts" setup>
import { checkPermi } from '@/utils/permission'

import EmployeeSalaryInfo from './employee-salary-info.vue'
import EmployeeSalaryCardInfo from './employee-salary-card-info.vue'
import EmployeeSalaryChangeRecordList from './employee-salary-change-record-list.vue'
import EmployeeSalaryHistoryList from './employee-salary-history-list.vue'
import EmployeeInsuranceInfo from './employee-insurance-info.vue'

defineOptions({ name: 'HrmEmployeeSalarySocialSecurity' })

defineProps<{
  employeeId: number
}>()
</script>

<template>
  <EmployeeSalaryInfo
    v-if="checkPermi(['hrm:salary:employee-info:query'])"
    :employee-id="employeeId"
  />
  <EmployeeSalaryCardInfo :employee-id="employeeId" />
  <EmployeeInsuranceInfo
    v-if="checkPermi(['hrm:insurance:employee-info:query'])"
    :employee-id="employeeId"
  />
  <EmployeeSalaryHistoryList
    v-if="checkPermi(['hrm:salary:month-record:query'])"
    :employee-id="employeeId"
  />
  <EmployeeSalaryChangeRecordList :employee-id="employeeId" />
</template>
