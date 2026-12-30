<!-- 热度排行：热门考试、热门题库 -->
<script lang="ts" setup>
import type { ExamHomeHotBank, ExamHomeHotExam } from '@/api/exam/home'

import { ExamRankColors } from '@/views/exam/utils'

defineOptions({ name: 'ExamHomeHotCard' })

defineProps<{
  hotBanks: ExamHomeHotBank[] // 热门题库，按热度倒序
  hotExams: ExamHomeHotExam[] // 热门考试，按热度倒序
}>()

const router = useRouter()
</script>

<template>
  <ElRow :gutter="16">
    <ElCol :md="12" :xs="24">
      <ContentWrap title="热门考试 Top 5">
        <ElTable :data="hotExams">
          <template #empty>
            <ElEmpty :image-size="60" description="暂无热门考试" />
          </template>
          <ElTableColumn align="center" label="排名" width="70">
            <template #default="scope">
              <ElTag
                v-if="ExamRankColors[scope.$index + 1]"
                :color="ExamRankColors[scope.$index + 1]"
                class="!border-none"
                effect="dark"
                round
              >
                {{ scope.$index + 1 }}
              </ElTag>
              <span v-else>{{ scope.$index + 1 }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="考试名称" min-width="160">
            <template #default="scope">
              <ElButton
                class="!whitespace-normal text-left"
                link
                type="primary"
                @click="router.push({ name: 'ExamExaminationDetail', query: { id: scope.row.id } })"
              >
                {{ scope.row.name }}
              </ElButton>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="参考人数" prop="attemptUserCount" width="100" />
          <ElTableColumn align="center" label="收藏人数" prop="favoriteCount" width="100" />
        </ElTable>
      </ContentWrap>
    </ElCol>
    <ElCol :md="12" :xs="24">
      <ContentWrap title="热门题库 Top 5">
        <ElTable :data="hotBanks">
          <template #empty>
            <ElEmpty :image-size="60" description="暂无热门题库" />
          </template>
          <ElTableColumn align="center" label="排名" width="70">
            <template #default="scope">
              <ElTag
                v-if="ExamRankColors[scope.$index + 1]"
                :color="ExamRankColors[scope.$index + 1]"
                class="!border-none"
                effect="dark"
                round
              >
                {{ scope.$index + 1 }}
              </ElTag>
              <span v-else>{{ scope.$index + 1 }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="题库名称" min-width="160">
            <template #default="scope">
              <ElButton
                v-if="router.hasRoute('ExamQuestion')"
                class="!whitespace-normal text-left"
                link
                type="primary"
                @click="router.push({ name: 'ExamQuestion', query: { bankId: scope.row.id } })"
              >
                {{ scope.row.name }}
              </ElButton>
              <span v-else>{{ scope.row.name }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" label="刷题人数" prop="practiceUserCount" width="100" />
          <ElTableColumn align="center" label="收藏人数" prop="favoriteCount" width="100" />
        </ElTable>
      </ContentWrap>
    </ElCol>
  </ElRow>
</template>
