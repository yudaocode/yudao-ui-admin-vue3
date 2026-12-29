<!-- 问卷首页待我填写 -->
<script lang="ts" setup>
import type { SurveyPortalRespVO } from '@/api/survey/portal/survey'

import { getPortalSurveyTodoPage } from '@/api/survey/portal/survey'
import { formatDate } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import SurveyHomePanel from './panel.vue'

defineOptions({ name: 'SurveyHomeTodo' })

const { push, hasRoute } = useRouter()

const permitted = checkPermi(['survey:portal-survey:query']) // 没有「我的问卷」权限时，不展示也不请求

const loading = ref(false)
const failed = ref(false)
const list = ref<SurveyPortalRespVO[]>([])

/** 加载待填写的问卷 */
async function loadList() {
  if (!permitted) {
    return
  }
  loading.value = true
  failed.value = false
  try {
    const data = await getPortalSurveyTodoPage({ pageNo: 1, pageSize: 5 })
    list.value = data.list
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadList)

let activated = false // 首次激活紧跟挂载，不重复加载
/** 从其它页面返回时刷新 */
onActivated(async () => {
  if (activated) {
    await loadList()
  }
  activated = true
})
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
