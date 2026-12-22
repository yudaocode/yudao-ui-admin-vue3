<script lang="ts" setup>
import type { HrmRecruitPostRespVO } from '@/api/hrm/recruit/post'
import { DICT_TYPE } from '@/utils/constants'
import { formatRecruitPostProgress } from '@/views/hrm/utils'

defineOptions({ name: 'HrmRecruitPostDetailsHeader' })

defineProps<{
  post: Partial<HrmRecruitPostRespVO>
  loading: boolean
}>()
</script>

<template>
  <div v-loading="loading">
    <div class="flex items-start justify-between gap-16px">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-10px">
          <span class="break-all text-xl font-bold">{{ post.postName }}</span>
          <DictTag
            v-if="post.status != null"
            :type="DICT_TYPE.HRM_RECRUIT_POST_STATUS"
            :value="post.status"
          />
        </div>
        <div class="mt-6px text-sm text-[var(--el-text-color-secondary)]">
          职位编号：{{ post.id }}
        </div>
      </div>
      <div>
        <slot></slot>
      </div>
    </div>
    <ContentWrap class="mt-10px">
      <ElDescriptions :column="5" direction="vertical">
        <ElDescriptionsItem label="用人部门">{{ post.deptName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="工作性质">
          <DictTag
            v-if="post.jobNature != null"
            :type="DICT_TYPE.HRM_RECRUIT_JOB_NATURE"
            :value="post.jobNature"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="工作城市">{{ post.areaName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="招聘负责人">{{ post.ownerEmployeeName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="招聘进度">
          {{ formatRecruitPostProgress(post) }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>
  </div>
</template>
