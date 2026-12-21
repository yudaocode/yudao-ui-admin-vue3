<script lang="ts" setup>
import type { HrmRecruitInterviewRespVO } from '@/api/hrm/recruit/interview'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'HrmRecruitCandidateInterviewList' })

defineProps<{
  interviewList: HrmRecruitInterviewRespVO[]
}>()
</script>

<template>
  <ContentWrap title="面试记录">
    <!-- 列表 -->
    <ElTable :data="interviewList" :show-overflow-tooltip="true" stripe>
      <ElTableColumn align="center" label="面试轮次" prop="stageNumber" width="100" />
      <ElTableColumn align="center" label="面试方式" prop="type" width="110">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_RECRUIT_INTERVIEW_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="主面试官" min-width="120" prop="interviewEmployeeName" />
      <ElTableColumn align="center" label="其他面试官" min-width="160">
        <template #default="scope">
          {{ scope.row.otherInterviewEmployeeNames?.join('、') }}
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="面试时间"
        prop="interviewTime"
        width="180"
      />
      <ElTableColumn align="center" label="面试地址" min-width="160" prop="address" />
      <ElTableColumn align="center" label="面试结果" prop="result" width="110">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.HRM_RECRUIT_INTERVIEW_RESULT" :value="scope.row.result" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="面试评价" min-width="180" prop="evaluate" />
      <ElTableColumn align="center" label="取消原因" min-width="160" prop="cancelReason" />
      <ElTableColumn align="center" label="备注" min-width="160" prop="remark" />
    </ElTable>
  </ContentWrap>
</template>
