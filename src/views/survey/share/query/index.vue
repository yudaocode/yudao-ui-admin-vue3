<!-- 公开查询页，免登录 -->
<script lang="ts" setup>
import SurveyShareQueryPage from './modules/page.vue'

defineOptions({ name: 'SurveyShareQuery' })

const route = useRoute()
const queryCode = computed(() => String(route.params.queryCode ?? '')) // 变化时重建页面，清除上一个查询页的密码与结果
</script>

<template>
  <SurveyShareQueryPage v-if="queryCode" :key="queryCode" :query-code="queryCode" />
</template>
