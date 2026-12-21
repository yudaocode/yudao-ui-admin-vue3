<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import { DICT_TYPE } from '@/utils/constants'
import { formatEmployeeIdType, formatHrmDateTime } from '@/views/hrm/utils'

defineOptions({ name: 'HrmEmployeeDetailsInfo' })

defineProps<{
  employee: HrmEmployeeRespVO
}>()

const activeNames = ref(['basicInfo', 'systemInfo']) // 默认展开的折叠面板
</script>

<template>
  <ContentWrap>
    <ElCollapse v-model="activeNames">
      <ElCollapseItem name="basicInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="员工姓名">{{ employee.name }}</ElDescriptionsItem>
          <ElDescriptionsItem label="手机号">{{ employee.mobile }}</ElDescriptionsItem>
          <ElDescriptionsItem label="性别">
            <dict-tag
              v-if="employee.sex != null"
              :type="DICT_TYPE.SYSTEM_USER_SEX"
              :value="employee.sex"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="年龄">{{ employee.age }}</ElDescriptionsItem>
          <ElDescriptionsItem label="国家或地区">{{ employee.country }}</ElDescriptionsItem>
          <ElDescriptionsItem label="民族">{{ employee.nation }}</ElDescriptionsItem>
          <ElDescriptionsItem label="证件类型">
            {{ formatEmployeeIdType(employee.idType) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="证件号码">{{ employee.idNumber }}</ElDescriptionsItem>
          <ElDescriptionsItem label="邮箱">{{ employee.email }}</ElDescriptionsItem>
          <ElDescriptionsItem label="籍贯">{{ employee.nativePlace }}</ElDescriptionsItem>
          <ElDescriptionsItem label="出生时间">
            {{ formatHrmDateTime(employee.birthday) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="最高学历">
            <dict-tag
              v-if="employee.highestEducation != null"
              :type="DICT_TYPE.HRM_EMPLOYEE_EDUCATION"
              :value="employee.highestEducation"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="户籍地址" :span="2">
            {{ employee.address }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="systemInfo">
        <template #title>
          <span class="text-base font-bold">系统信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="后台账号">{{ employee.userNickname }}</ElDescriptionsItem>
          <ElDescriptionsItem label="账号编号">{{ employee.userId }}</ElDescriptionsItem>
          <ElDescriptionsItem label="候选人编号">{{ employee.candidateId }}</ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatHrmDateTime(employee.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注" :span="4">{{ employee.remark }}</ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
