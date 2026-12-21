<!-- 考勤报表页 -->
<script setup lang="ts">
import OaAttendanceMonthReport from './modules/oa-attendance-month-report.vue'
import OaAttendanceWeekReport from './modules/oa-attendance-week-report.vue'

defineOptions({ name: 'OaAttendanceReport' })

const activeTab = ref('week') // 当前报表类型
</script>

<template>
  <doc-alert
    title="【流程】考勤、请假、加班、转正与离职"
    url="https://doc.iocoder.cn/oa/attendance-application/"
  />
  <!-- 考勤报表 -->
  <ContentWrap>
    <ElTabs v-model="activeTab">
      <ElTabPane label="周报" name="week">
        <OaAttendanceWeekReport />
      </ElTabPane>
      <ElTabPane label="月报" name="month" lazy>
        <OaAttendanceMonthReport />
      </ElTabPane>
    </ElTabs>
  </ContentWrap>
</template>
