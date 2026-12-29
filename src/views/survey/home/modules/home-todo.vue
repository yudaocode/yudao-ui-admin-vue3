<!-- 问卷首页待我填写 -->
<script lang="ts" setup>
// TODO @AI：按照风格，是不是前缀都要去掉噢；
import type { SurveyPortalRespVO } from '@/api/survey/portal/survey'

import { getPortalSurveyTodoPage } from '@/api/survey/portal/survey'
import { formatDate } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import SurveyHomePanel from './home-panel.vue'
import { useHomeLoad } from './use-home-load'

defineOptions({ name: 'SurveyHomeTodo' })

const { push, hasRoute } = useRouter()

const permitted = checkPermi(['survey:portal-survey:query']) // 没有「我的问卷」权限时，不展示也不请求

const list = ref<SurveyPortalRespVO[]>([])
const {
  loading,
  failed,
  load: loadList
} = useHomeLoad(
  async () => (permitted ? (await getPortalSurveyTodoPage({ pageNo: 1, pageSize: 5 })).list : []),
  (data) => {
    list.value = data
  }
)
</script>

<template>
  <SurveyHomePanel
    v-if="permitted"
    title="待我填写"
    :loading="loading"
    :failed="failed"
    :empty="list.length === 0"
    empty-text="没有待填写的问卷"
    @retry="loadList"
  >
    <template #extra>
      <ElButton
        v-if="hasRoute('SurveyPortalSurvey')"
        link
        type="primary"
        @click="push({ name: 'SurveyPortalSurvey' })"
      >
        更多
      </ElButton>
    </template>
    <div
      v-for="item in list"
      :key="item.surveyId"
      class="flex items-center gap-12px border-b border-[var(--el-border-color-lighter)] py-10px last:border-b-0"
    >
      <div class="min-w-0 flex-1">
        <div class="truncate text-14px" :title="item.title">{{ item.title }}</div>
        <div class="mt-2px text-12px text-[var(--el-text-color-secondary)]">
          {{ item.endTime ? `${formatDate(item.endTime, 'YYYY-MM-DD HH:mm')} 截止` : '长期有效' }}
        </div>
      </div>
      <ElButton
        size="small"
        type="primary"
        plain
        @click="push({ name: 'SurveyPortalAnswer', query: { id: item.surveyId } })"
      >
        去填写
      </ElButton>
    </div>
  </SurveyHomePanel>
</template>
