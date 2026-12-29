<!-- 待办：进行中的考试、待阅卷 -->
<script lang="ts" setup>
import type { ExamHomeMarkingExam, ExamHomeOngoingExam } from '@/api/exam/home'

import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'ExamHomeTodoCard' })

defineProps<{
  ongoingExams?: ExamHomeOngoingExam[] // 进行中的考试；没有考试查询权限时为空，不展示
  markingExams: ExamHomeMarkingExam[] // 待阅卷的考试
}>()

const router = useRouter()
</script>

<template>
  <ElRow :gutter="16">
    <ElCol v-if="ongoingExams" :md="12" :xs="24">
      <ContentWrap title="进行中的考试">
        <ElTable :data="ongoingExams">
          <ElTableColumn label="考试名称" min-width="160">
            <template #default="scope">
              <ElButton
                class="!whitespace-normal text-left"
                link
                type="primary"
                @click="
                  router.push({
                    name: 'ExamExaminationDetail',
                    params: { examinationId: scope.row.id }
                  })
                "
              >
                {{ scope.row.name }}
              </ElButton>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="答题中" prop="answeringCount" width="80" />
          <ElTableColumn align="center" label="已交卷份数 / 应考" width="135">
            <template #default="scope">
              {{ scope.row.submittedCount }} / {{ scope.row.candidateCount }}
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="截止时间" width="170">
            <template #default="scope">{{ formatDateTime(scope.row.endTime) }}</template>
          </ElTableColumn>
        </ElTable>
      </ContentWrap>
    </ElCol>
    <ElCol :md="12" :xs="24">
      <ContentWrap title="待阅卷">
        <ElTable :data="markingExams">
          <ElTableColumn label="考试名称" min-width="160">
            <template #default="scope">
              <ElButton
                class="!whitespace-normal text-left"
                link
                type="primary"
                @click="
                  router.push({ name: 'ExamMarkWorkbench', query: { examinationId: scope.row.id } })
                "
              >
                {{ scope.row.name }}
              </ElButton>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="待阅份数" prop="markingCount" width="100" />
          <ElTableColumn align="center" label="最早交卷" width="170">
            <template #default="scope">{{ formatDateTime(scope.row.firstSubmitTime) }}</template>
          </ElTableColumn>
        </ElTable>
      </ContentWrap>
    </ElCol>
  </ElRow>
</template>
