<script lang="ts" setup>
import type { HrmRecruitCandidateRespVO } from '@/api/hrm/recruit/candidate'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'HrmRecruitCandidateDetailsHeader' })

defineProps<{
  candidate: Partial<HrmRecruitCandidateRespVO>
  loading: boolean
}>()
</script>

<template>
  <div v-loading="loading">
    <div class="flex items-start justify-between gap-16px">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-10px">
          <span class="break-all text-xl font-bold">{{ candidate.name }}</span>
          <DictTag
            v-if="candidate.status != null"
            :type="DICT_TYPE.HRM_RECRUIT_CANDIDATE_STATUS"
            :value="candidate.status"
          />
        </div>
        <div class="mt-6px text-sm text-[var(--el-text-color-secondary)]">
          候选人编号：{{ candidate.id }}
        </div>
      </div>
      <div><slot></slot></div>
    </div>
    <ContentWrap class="mt-10px">
      <ElDescriptions :column="5" direction="vertical">
        <ElDescriptionsItem label="应聘职位">
          <span>{{ candidate.postName }}</span>
        </ElDescriptionsItem>
        <ElDescriptionsItem label="用人部门">
          <span>{{ candidate.deptName }}</span>
        </ElDescriptionsItem>
        <ElDescriptionsItem label="招聘负责人">
          <span>{{ candidate.ownerEmployeeName }}</span>
        </ElDescriptionsItem>
        <ElDescriptionsItem label="招聘渠道">
          <span>{{ candidate.channelName }}</span>
        </ElDescriptionsItem>
        <ElDescriptionsItem label="当前面试">
          {{ formatDateTime(candidate.interviewTime) }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>
  </div>
</template>
