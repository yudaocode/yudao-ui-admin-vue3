<!-- 我的收藏：考试、题库、试题 -->
<script lang="ts" setup>
import BankList from './modules/bank-list.vue'
import ExamList from './modules/exam-list.vue'
import QuestionList from './modules/question-list.vue'

defineOptions({ name: 'ExamPortalFavorite' })

const activeTab = ref('exam') // 当前的标签页
</script>

<template>
  <ContentWrap>
    <ElTabs v-model="activeTab">
      <ElTabPane label="收藏的考试" lazy name="exam">
        <ExamList />
      </ElTabPane>
      <ElTabPane label="收藏的题库" lazy name="bank">
        <BankList />
      </ElTabPane>
      <ElTabPane label="收藏的试题" lazy name="question">
        <QuestionList />
      </ElTabPane>
    </ElTabs>
  </ContentWrap>
</template>
