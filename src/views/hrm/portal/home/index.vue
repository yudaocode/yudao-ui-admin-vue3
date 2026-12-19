<!-- 员工个人工作台 -->
<script lang="ts" setup>
import type { HrmPortalEmployeeRespVO } from '@/api/hrm/portal/employee'
import type { HrmPortalSalarySlipUnreadSummaryRespVO } from '@/api/hrm/portal/salary/slip'
import type { HrmHomeCalendarItemRespVO } from '@/api/hrm/home'
import { getEmployee } from '@/api/hrm/portal/employee'
import { getEmployeeHomeCalendar } from '@/api/hrm/portal/home/calendar'
import { getUnreadSalarySlipSummary } from '@/api/hrm/portal/salary/slip'
import { HrmHomeCalendar } from '@/views/hrm/home/components'
import { HrmHomeCalendarItemType } from '@/utils/constants'
import { checkHrmPortalAccess } from '@/views/hrm/utils'

import EmployeeSurvey from './modules/employee-survey.vue'

defineOptions({ name: 'HrmPortalHome' })

const router = useRouter()
const accessible = ref(false)
const initialized = ref(false) // 是否已完成首次访问检查
const loading = ref(false)
const employee = ref<HrmPortalEmployeeRespVO>()
const salarySlipSummary = ref<HrmPortalSalarySlipUnreadSummaryRespVO>()
const calendarRef = ref<InstanceType<typeof HrmHomeCalendar>>()

/** 员工端仅为个人备忘展示具体时间 */
function isCalendarItemTimeVisible(item: HrmHomeCalendarItemRespVO) {
  return item.type === HrmHomeCalendarItemType.NOTE
}

/** 刷新员工工作台 */
async function refreshAll() {
  loading.value = true
  try {
    const [employeeData, salarySummary] = await Promise.all([
      getEmployee(),
      getUnreadSalarySlipSummary(),
      calendarRef.value?.refresh()
    ])
    employee.value = employeeData
    salarySlipSummary.value = salarySummary
  } finally {
    loading.value = false
  }
}

/** 初始化个人工作台 */
onMounted(async () => {
  accessible.value = await checkHrmPortalAccess(router)
  initialized.value = true
  if (!accessible.value) {
    return
  }
  await nextTick()
  await refreshAll()
})

/** 页面激活时刷新个人工作台 */
onActivated(async () => {
  if (!initialized.value) {
    return
  }
  accessible.value = await checkHrmPortalAccess(router)
  if (!accessible.value) {
    return
  }
  await nextTick()
  await refreshAll()
})
</script>

<template>
  <doc-alert title="【员工】员工管理" url="https://doc.iocoder.cn/hrm/employee/" />

  <div v-if="accessible" v-loading="loading">
    <el-row :gutter="16">
      <el-col :span="16">
        <EmployeeSurvey :employee="employee" :salary-slip-summary="salarySlipSummary" />
      </el-col>
      <el-col :span="8">
        <HrmHomeCalendar
          ref="calendarRef"
          :get-calendar-items="getEmployeeHomeCalendar"
          :show-item-time="isCalendarItemTimeVisible"
        />
      </el-col>
    </el-row>
  </div>
</template>
