<script lang="ts" setup>
import type { HrmSalaryEmployeeInfoRespVO } from '@/api/hrm/salary/employee-info'
import { DICT_TYPE } from '@/utils/constants'
import { formatHrmDate, formatHrmMoney } from '@/views/hrm/utils'

defineOptions({ name: 'HrmSalaryEmployeeInfoDetails' })

defineProps<{
  salaryEmployee: HrmSalaryEmployeeInfoRespVO
}>()
</script>

<template>
  <template v-if="salaryEmployee.id">
    <ContentWrap>
      <ElDescriptions :column="3" border>
        <ElDescriptionsItem label="正式工资">
          {{ formatHrmMoney(salaryEmployee.regularSalary) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="试用期工资">
          {{ formatHrmMoney(salaryEmployee.probationSalary) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="生效日期">
          {{ formatHrmDate(salaryEmployee.effectTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="调整原因">
          <dict-tag
            v-if="salaryEmployee.changeReason != null"
            :type="DICT_TYPE.HRM_SALARY_CHANGE_REASON"
            :value="salaryEmployee.changeReason"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="档案状态">
          <dict-tag
            v-if="salaryEmployee.changeType != null"
            :type="DICT_TYPE.HRM_SALARY_CHANGE_TYPE"
            :value="salaryEmployee.changeType"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="备注">{{ salaryEmployee.remark }}</ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>

    <ElRow :gutter="16">
      <ElCol :span="12">
        <ContentWrap title="正式工资明细">
          <ElTable :data="salaryEmployee.salaryOptions || []" :stripe="true">
            <ElTableColumn label="薪资项" min-width="160" prop="name" />
            <ElTableColumn align="center" label="编码" prop="code" width="110" />
            <ElTableColumn align="right" label="金额" width="130">
              <template #default="scope">{{ formatHrmMoney(scope.row.value) }}</template>
            </ElTableColumn>
          </ElTable>
        </ContentWrap>
      </ElCol>
      <ElCol :span="12">
        <ContentWrap title="试用期工资明细">
          <ElTable :data="salaryEmployee.probationSalaryOptions || []" :stripe="true">
            <ElTableColumn label="薪资项" min-width="160" prop="name" />
            <ElTableColumn align="center" label="编码" prop="code" width="110" />
            <ElTableColumn align="right" label="金额" width="130">
              <template #default="scope">{{ formatHrmMoney(scope.row.value) }}</template>
            </ElTableColumn>
          </ElTable>
        </ContentWrap>
      </ElCol>
    </ElRow>
  </template>

  <ContentWrap v-else>
    <ElEmpty description="该员工尚未定薪" />
  </ContentWrap>
</template>
