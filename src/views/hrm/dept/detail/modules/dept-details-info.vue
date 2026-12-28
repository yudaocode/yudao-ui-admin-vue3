<script lang="ts" setup>
import type { DeptRespVO } from '@/api/system/dept'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'HrmDeptDetailsInfo' })

defineProps<{
  dept: Partial<DeptRespVO>
  parentDeptName?: string
  leaderUserName?: string
}>()

const activeNames = ref(['basicInfo']) // 默认展开基本信息
</script>

<template>
  <ContentWrap>
    <ElCollapse v-model="activeNames">
      <ElCollapseItem name="basicInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <ElDescriptions :column="3">
          <ElDescriptionsItem label="部门名称">{{ dept.name }}</ElDescriptionsItem>
          <ElDescriptionsItem label="上级部门">{{ parentDeptName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="部门负责人">{{ leaderUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="显示排序">{{ dept.sort }}</ElDescriptionsItem>
          <ElDescriptionsItem label="联系电话">{{ dept.phone }}</ElDescriptionsItem>
          <ElDescriptionsItem label="邮箱">{{ dept.email }}</ElDescriptionsItem>
          <ElDescriptionsItem label="状态">
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="dept.status ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(dept.createTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
