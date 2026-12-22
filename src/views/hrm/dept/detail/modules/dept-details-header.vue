<script lang="ts" setup>
import type { DeptRespVO } from '@/api/system/dept'
import { DICT_TYPE } from '@/utils/constants'

defineOptions({ name: 'HrmDeptDetailsHeader' })

defineProps<{
  dept: Partial<DeptRespVO>
  parentDeptName?: string
  leaderUserName?: string
  statistics: {
    activeCount: number
    fullTimeCount: number
    nonFullTimeCount: number
  }
  loading: boolean
}>()
</script>

<template>
  <div v-loading="loading">
    <div class="flex items-start justify-between gap-16px">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-10px">
          <span class="break-all text-xl font-bold">{{ dept.name }}</span>
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="dept.status ?? ''" />
        </div>
        <div class="mt-6px text-sm text-[var(--el-text-color-secondary)]">
          部门编号：{{ dept.id }}
        </div>
      </div>
      <div><slot></slot></div>
    </div>
    <ContentWrap class="mt-10px">
      <ElDescriptions :column="5" direction="vertical">
        <ElDescriptionsItem label="上级部门">{{ parentDeptName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="部门负责人">{{ leaderUserName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="在职员工">
          {{ statistics.activeCount }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="全职员工">
          {{ statistics.fullTimeCount }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="非全职人数">
          {{ statistics.nonFullTimeCount }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>
  </div>
</template>
