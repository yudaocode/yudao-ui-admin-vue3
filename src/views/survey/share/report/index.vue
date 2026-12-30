<!-- 公开统计报表页，免登录 -->
<script lang="ts" setup>
import SurveyShareReportPage from './modules/page.vue'

defineOptions({ name: 'SurveyShareReport' })

const route = useRoute()
const code = computed(() => String(route.params.code ?? '')) // 变化时重建页面，清除上一份报表的密码与数据
</script>

<template>
  <SurveyShareReportPage v-if="code" :key="code" :code="code" />
</template>
