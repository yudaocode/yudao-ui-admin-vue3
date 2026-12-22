<script lang="ts" setup>
import type { HrmEmployeeQuitInfoRespVO } from '@/api/hrm/employee/quit-info'
import type { HrmPortalEmployeeRespVO } from '@/api/hrm/portal/employee'
import { getEmployeeQuitInfo } from '@/api/hrm/portal/employee/quit-info'
import { DICT_TYPE } from '@/utils/constants'
import {
  formatEmployeeQuitReason,
  formatEmployeeQuitType,
  formatHrmDate,
  formatHrmDateTime
} from '@/views/hrm/utils'

defineOptions({ name: 'HrmPortalEmployeePostInfo' })

defineProps<{
  employee: Partial<HrmPortalEmployeeRespVO>
}>()

const loading = ref(false) // 离职信息加载中
const quitInfo = ref<HrmEmployeeQuitInfoRespVO>() // 离职信息

/** 获得当前员工离职信息 */
async function getQuitInfo() {
  loading.value = true
  try {
    quitInfo.value = await getEmployeeQuitInfo()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getQuitInfo)

defineExpose({ getQuitInfo })
</script>

<template>
  <div v-loading="loading">
    <ContentWrap title="岗位信息">
      <ElDescriptions :column="4" border>
        <ElDescriptionsItem label="工号">{{ employee.jobNumber }}</ElDescriptionsItem>
        <ElDescriptionsItem label="部门">{{ employee.deptName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="岗位">{{ employee.postName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="岗位职级">{{ employee.postLevel }}</ElDescriptionsItem>
        <ElDescriptionsItem label="直属上级">
          {{ employee.leaderEmployeeName }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="入职状态">
          <DictTag
            v-if="employee.entryStatus != null"
            :type="DICT_TYPE.HRM_EMPLOYEE_ENTRY_STATUS"
            :value="employee.entryStatus"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="员工状态">
          <DictTag
            v-if="employee.status != null"
            :type="DICT_TYPE.HRM_EMPLOYEE_STATUS"
            :value="employee.status"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="聘用形式">
          <DictTag
            v-if="employee.type != null"
            :type="DICT_TYPE.HRM_EMPLOYEE_TYPE"
            :value="employee.type"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="入职时间">
          {{ formatHrmDateTime(employee.entryTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="转正时间">
          {{ formatHrmDateTime(employee.regularTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="试用期">
          {{ employee.probation != null ? `${employee.probation} 个月` : '' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="司龄">
          {{ employee.companyAge != null ? `${employee.companyAge} 年` : '' }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="工作城市">{{ employee.workCity }}</ElDescriptionsItem>
        <ElDescriptionsItem label="工作地点">{{ employee.workAddress }}</ElDescriptionsItem>
        <ElDescriptionsItem label="详细地址" :span="2">
          {{ employee.workDetailAddress }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>

    <ContentWrap v-if="quitInfo" title="离职信息">
      <ElDescriptions :column="4" border>
        <ElDescriptionsItem label="计划离职时间">
          {{ formatHrmDateTime(quitInfo.planQuitTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="申请离职日期">
          {{ formatHrmDate(quitInfo.applyQuitTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="薪资结算日期">
          {{ formatHrmDate(quitInfo.salarySettlementTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="离职类型">
          {{ formatEmployeeQuitType(quitInfo.type) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="离职原因">
          {{ formatEmployeeQuitReason(quitInfo.reason) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="备注" :span="3">{{ quitInfo.remark }}</ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>
  </div>
</template>
