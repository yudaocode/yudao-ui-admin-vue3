<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'

import EmployeeCertificateList from './employee-certificate-list.vue'
import EmployeeContactList from './employee-contact-list.vue'
import EmployeeDetailsInfo from './employee-details-info.vue'
import EmployeeEducationExperienceList from './employee-education-experience-list.vue'
import EmployeeTrainingExperienceList from './employee-training-experience-list.vue'
import EmployeeWorkExperienceList from './employee-work-experience-list.vue'

defineOptions({ name: 'HrmEmployeeBasicInfo' })

defineProps<{
  employee: HrmEmployeeRespVO
  employeeId: number
}>()
</script>

<template>
  <EmployeeDetailsInfo :employee="employee" />
  <ContentWrap title="教育经历">
    <EmployeeEducationExperienceList :employee-id="employeeId" />
  </ContentWrap>
  <ContentWrap title="工作经历">
    <EmployeeWorkExperienceList :employee-id="employeeId" />
  </ContentWrap>
  <ContentWrap title="证书/证件">
    <EmployeeCertificateList :employee-id="employeeId" />
  </ContentWrap>
  <ContentWrap title="培训经历">
    <EmployeeTrainingExperienceList :employee-id="employeeId" />
  </ContentWrap>
  <ContentWrap title="联系人">
    <EmployeeContactList :employee-id="employeeId" />
  </ContentWrap>
</template>
