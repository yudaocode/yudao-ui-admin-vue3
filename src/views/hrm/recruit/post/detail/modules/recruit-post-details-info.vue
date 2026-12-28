<script lang="ts" setup>
import type { HrmRecruitPostRespVO } from '@/api/hrm/recruit/post'
import { DICT_TYPE, HrmRecruitPostStatus } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatRecruitPostAge, formatRecruitPostSalary } from '@/views/hrm/utils'

defineOptions({ name: 'HrmRecruitPostDetailsInfo' })

defineProps<{
  post: Partial<HrmRecruitPostRespVO>
}>()

const activeNames = ref(['basicInfo', 'description']) // 默认展开的折叠面板
</script>

<template>
  <ContentWrap>
    <ElCollapse v-model="activeNames">
      <ElCollapseItem name="basicInfo">
        <template #title>
          <span class="text-base font-bold">基本信息</span>
        </template>
        <ElDescriptions :column="4">
          <ElDescriptionsItem label="职位名称">{{ post.postName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="用人部门">{{ post.deptName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="工作性质">
            <DictTag
              v-if="post.jobNature != null"
              :type="DICT_TYPE.HRM_RECRUIT_JOB_NATURE"
              :value="post.jobNature"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="工作城市">{{ post.areaName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="招聘人数">{{ post.recruitNum }}</ElDescriptionsItem>
          <ElDescriptionsItem label="已入职人数">
            {{ post.hasEntryNum ?? 0 }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="招聘原因" :span="2">{{ post.reason }}</ElDescriptionsItem>
          <ElDescriptionsItem label="工作经验">
            <DictTag
              v-if="post.workTime != null"
              :type="DICT_TYPE.HRM_RECRUIT_WORK_TIME"
              :value="post.workTime"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="学历要求">
            <DictTag
              v-if="post.educationRequire != null"
              :type="DICT_TYPE.HRM_RECRUIT_POST_EDUCATION"
              :value="post.educationRequire"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="薪资范围">
            {{ formatRecruitPostSalary(post) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="年龄要求">
            {{ formatRecruitPostAge(post) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="最迟到岗时间">
            {{ formatDateTime(post.latestEntryTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="紧急程度">
            <DictTag
              v-if="post.emergencyLevel != null"
              :type="DICT_TYPE.HRM_RECRUIT_EMERGENCY_LEVEL"
              :value="post.emergencyLevel"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="招聘负责人">
            {{ post.ownerEmployeeName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="职位类型">{{ post.postTypeName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="面试官" :span="2">
            {{ post.interviewEmployeeNames?.join('、') }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="状态">
            <DictTag
              v-if="post.status != null"
              :type="DICT_TYPE.HRM_RECRUIT_POST_STATUS"
              :value="post.status"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem
            v-if="post.status === HrmRecruitPostStatus.STOPPED"
            label="停止原因"
            :span="2"
          >
            {{ post.stopReason }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDateTime(post.createTime) }}
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCollapseItem>
      <ElCollapseItem name="description">
        <template #title>
          <span class="text-base font-bold">职位描述</span>
        </template>
        <div class="min-h-32px whitespace-pre-wrap break-words">{{ post.description }}</div>
      </ElCollapseItem>
    </ElCollapse>
  </ContentWrap>
</template>
