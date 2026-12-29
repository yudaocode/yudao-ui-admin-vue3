<!-- 答卷详情：阅卷、管理员查看与改分，由 scene 区分；权限由各自的接口校验 -->
<script lang="ts" setup>
import { parseId } from '@/utils'

import AdminPanel from './modules/admin-panel.vue'
import MarkPanel from './modules/mark-panel.vue'

defineOptions({ name: 'ExamAnswerDetail' })

const route = useRoute()

const answerId = computed(() => parseId(route.query.id)) // 答卷编号；不合法时为空，变化时由面板的 key 触发重新加载
const scene = computed(() => route.query.scene)
</script>

<template>
  <ContentWrap v-if="!answerId">
    <ElEmpty description="答卷编号不正确" />
  </ContentWrap>
  <MarkPanel v-else-if="scene === 'mark'" :key="answerId" :answer-id="answerId" />
  <AdminPanel v-else-if="scene === 'admin'" :key="answerId" :answer-id="answerId" />
  <ContentWrap v-else>
    <ElEmpty description="答卷详情场景不正确" />
  </ContentWrap>
</template>
