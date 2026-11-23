<template>
  <ReportCardList :report-type="AJ_REPORT_TYPE.DASHBOARD" />
</template>
<script lang="ts" setup>
import { AJ_REPORT_TYPE } from '../utils/constants'
import ReportCardList from '../components/ReportCardList.vue'

// TODO @AI：ReportCardList 貌似就 2 个列表 在用？是不是没必要封装成一个组件？自己维护更好吧？？？
defineOptions({ name: 'ReportAjDashboard' })
</script>
