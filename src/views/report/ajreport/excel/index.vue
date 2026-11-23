<template>
  <ReportCardList :report-type="AJ_REPORT_TYPE.EXCEL" />
</template>
<script lang="ts" setup>
import { AJ_REPORT_TYPE } from '../utils/constants'
import ReportCardList from '../components/ReportCardList.vue'

// TODO @AI：应该自己维护吧，去掉 ReportCardList；
defineOptions({ name: 'ReportAjExcel' })
</script>
