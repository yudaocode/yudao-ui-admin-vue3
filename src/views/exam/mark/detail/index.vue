<!-- 答卷详情：阅卷、管理员查看与改分、考生回看，由 scene 区分；权限由各自的接口校验 -->
<script lang="ts" setup>
import { parseId } from '@/utils/id'

import AdminPanel from './modules/admin-panel.vue'
import MarkPanel from './modules/mark-panel.vue'
import PortalPanel from './modules/portal-panel.vue'

defineOptions({ name: 'ExamAnswerDetail' })

const route = useRoute()

const answerId = ref(parseId(route.params.answerId)!)
const scene = ref(route.query.scene)

// 同路由切换答卷编号或场景时同步刷新
// TODO @AI：注释风格？
watch(
  () => [route.params.answerId, route.query.scene],
  ([value, nextScene]) => {
    if (route.name === 'ExamAnswerDetail' && value) {
      answerId.value = parseId(value)!
      scene.value = nextScene
    }
  }
)
</script>

<template>
  <MarkPanel v-if="scene === 'mark'" :key="answerId" :answer-id="answerId" />
  <AdminPanel v-else-if="scene === 'admin'" :key="answerId" :answer-id="answerId" />
  <PortalPanel v-else :key="answerId" :answer-id="answerId" />
</template>
