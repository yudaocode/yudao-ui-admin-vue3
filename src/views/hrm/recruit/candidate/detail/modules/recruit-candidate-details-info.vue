<script lang="ts" setup>
import type { HrmRecruitCandidateRespVO } from '@/api/hrm/recruit/candidate'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'HrmRecruitCandidateDetailsInfo' })

defineProps<{
  candidate: Partial<HrmRecruitCandidateRespVO>
}>()

const activeNames = ref(['candidateInfo', 'recruitInfo']) // 默认展开的折叠面板
</script>

<template>
  <ContentWrap>
    <ElCollapse v-model="activeNames">
      <ElCollapseItem name="candidateInfo">
        <template #title><span class="text-base font-bold">候选人信息</span></template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="候选人姓名">{{ candidate.name }}</ElDescriptionsItem>
          <ElDescriptionsItem label="手机号码">{{ candidate.mobile }}</ElDescriptionsItem>
          <ElDescriptionsItem label="性别">
            <DictTag
              v-if="candidate.sex != null"
              :type="DICT_TYPE.SYSTEM_USER_SEX"
              :value="candidate.sex"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="年龄">{{ candidate.age }}</ElDescriptionsItem>
          <ElDescriptionsItem label="邮箱">{{ candidate.email }}</ElDescriptionsItem>
          <ElDescriptionsItem label="工作年限">
            {{ candidate.workTime != null ? `${candidate.workTime} 年` : '' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="学历">
            <DictTag
              v-if="candidate.education != null"
              :type="DICT_TYPE.HRM_RECRUIT_CANDIDATE_EDUCATION"
              :value="candidate.education"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="毕业院校">
            {{ candidate.graduateSchool }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="最近工作单位">
            {{ candidate.latestWorkPlace }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注" :span="4">{{ candidate.remark }}</ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="recruitInfo">
        <template #title><span class="text-base font-bold">招聘信息</span></template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="应聘职位">{{ candidate.postName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="用人部门">{{ candidate.deptName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="招聘负责人">
            {{ candidate.ownerEmployeeName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="招聘渠道">{{ candidate.channelName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="候选人状态">
            <DictTag
              v-if="candidate.status != null"
              :type="DICT_TYPE.HRM_RECRUIT_CANDIDATE_STATUS"
              :value="candidate.status"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="面试轮次">
            {{ candidate.stageNumber ?? 0 }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="状态更新时间">
            {{ formatDateTime(candidate.statusUpdateTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="入职时间">
            {{ formatDateTime(candidate.entryTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="淘汰原因" :span="2">
            {{ candidate.eliminate }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="创建人">{{ candidate.creatorName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(candidate.createTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
