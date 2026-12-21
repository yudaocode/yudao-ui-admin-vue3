<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import { DICT_TYPE } from '@/utils/constants'
import { formatHrmDateTime } from '@/views/hrm/utils'

import EmployeeChangeRecordList from './employee-change-record-list.vue'
import EmployeeQuitInfo from './employee-quit-info.vue'

defineOptions({ name: 'HrmEmployeePostInfo' })

defineProps<{
  employee: HrmEmployeeRespVO
  employeeId: number
}>()
const emit = defineEmits<{
  'edit-quit': []
  refresh: []
}>() // 定义离职编辑与刷新事件

const changeRecordListRef = ref<InstanceType<typeof EmployeeChangeRecordList>>() // 员工异动列表 Ref
const quitInfoRef = ref<InstanceType<typeof EmployeeQuitInfo>>() // 员工离职信息 Ref

/** 刷新员工异动记录 */
function refreshChangeRecordList() {
  return changeRecordListRef.value?.handleRefresh()
}

/** 刷新员工离职信息 */
function refreshQuitInfo() {
  return quitInfoRef.value?.getQuitInfo()
}

defineExpose({ refreshChangeRecordList, refreshQuitInfo })
</script>

<template>
  <ContentWrap>
    <ElDescriptions :column="4">
      <ElDescriptionsItem label="工号">{{ employee.jobNumber }}</ElDescriptionsItem>
      <ElDescriptionsItem label="所属部门">{{ employee.deptName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="岗位">{{ employee.postName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="岗位职级">{{ employee.postLevel }}</ElDescriptionsItem>
      <ElDescriptionsItem label="直属上级">
        {{ employee.leaderEmployeeName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="入职状态">
        <dict-tag
          v-if="employee.entryStatus != null"
          :type="DICT_TYPE.HRM_EMPLOYEE_ENTRY_STATUS"
          :value="employee.entryStatus"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="员工状态">
        <dict-tag
          v-if="employee.status != null"
          :type="DICT_TYPE.HRM_EMPLOYEE_STATUS"
          :value="employee.status"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="聘用形式">
        <dict-tag
          v-if="employee.type != null"
          :type="DICT_TYPE.HRM_EMPLOYEE_TYPE"
          :value="employee.type"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="入职时间">
        {{ formatHrmDateTime(employee.entryTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="试用期">
        {{ employee.probation != null ? `${employee.probation} 个月` : '' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="转正时间">
        {{ formatHrmDateTime(employee.regularTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="离职时间">
        {{ formatHrmDateTime(employee.leaveTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="工作城市">{{ employee.workCity }}</ElDescriptionsItem>
      <ElDescriptionsItem label="工作地点">{{ employee.workAddress }}</ElDescriptionsItem>
      <ElDescriptionsItem label="详细地址" :span="2">
        {{ employee.workDetailAddress }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="招聘渠道">{{ employee.channelName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="司龄起算时间">
        {{ formatHrmDateTime(employee.companyAgeStartTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="司龄">
        {{ employee.companyAge != null ? `${employee.companyAge} 年` : '' }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </ContentWrap>

  <ContentWrap title="异动记录">
    <EmployeeChangeRecordList
      ref="changeRecordListRef"
      :employee="employee"
      :employee-id="employeeId"
      @success="emit('refresh')"
    />
  </ContentWrap>
  <EmployeeQuitInfo ref="quitInfoRef" :employee-id="employeeId" @edit="emit('edit-quit')" />
</template>
