<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import { DICT_TYPE } from '@/utils/constants'

defineOptions({ name: 'HrmEmployeeDetailsHeader' })

defineProps<{
  employee: Partial<HrmEmployeeRespVO>
  loading: boolean
}>()
</script>

<template>
  <div v-loading="loading">
    <div class="flex items-start justify-between gap-16px">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-10px">
          <span class="break-all text-xl font-bold">{{ employee.name }}</span>
          <DictTag
            v-if="employee.entryStatus != null"
            :type="DICT_TYPE.HRM_EMPLOYEE_ENTRY_STATUS"
            :value="employee.entryStatus"
          />
          <DictTag
            v-if="employee.status != null"
            :type="DICT_TYPE.HRM_EMPLOYEE_STATUS"
            :value="employee.status"
          />
        </div>
        <div class="mt-6px text-sm text-[var(--el-text-color-secondary)]">
          员工编号：{{ employee.id }}
        </div>
      </div>
      <div><slot></slot></div>
    </div>
    <ContentWrap class="mt-10px">
      <ElDescriptions :column="5" direction="vertical">
        <ElDescriptionsItem label="所属部门">{{ employee.deptName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="岗位">{{ employee.postName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="工号">{{ employee.jobNumber }}</ElDescriptionsItem>
        <ElDescriptionsItem label="手机号">{{ employee.mobile }}</ElDescriptionsItem>
        <ElDescriptionsItem label="直属上级">
          {{ employee.leaderEmployeeName }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>
  </div>
</template>
