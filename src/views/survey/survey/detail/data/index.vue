<!-- 详情页：数据 -->
<script lang="ts" setup>
import type { DataView } from './utils'
import type { SurveyRespVO } from '@/api/survey/survey'

import SurveyDetailViewNav from '../modules/view-nav.vue'
import DataCross from './modules/cross.vue'
import DataEvaluation from './modules/evaluation.vue'
import DataOverview from './modules/overview.vue'
import DataAnswer from './modules/answer.vue'
import DataStatistics from './modules/statistics.vue'
import { useDataProvider } from './use-data-context'

defineOptions({ name: 'SurveyDetailData' })
const props = defineProps<{
  survey: SurveyRespVO
  surveyId: number
}>()

const route = useRoute()
const router = useRouter()

// TODO @AI：我们项目里，一般是 json 么？还是 html 直接写噢？
const views = [
  { key: 'overview', label: '概览', icon: 'ep:data-line', component: DataOverview },
  { key: 'answer', label: '答卷', icon: 'ep:document', component: DataAnswer },
  { key: 'statistics', label: '分题统计', icon: 'ep:histogram', component: DataStatistics },
  { key: 'cross', label: '交叉分析', icon: 'ep:grid', component: DataCross },
  { key: 'evaluation', label: '测评', icon: 'ep:data-analysis', component: DataEvaluation }
]
const viewKey = ref<string>()
const active = computed(() => views.find((item) => item.key === viewKey.value) ?? views[0])

const { failed, load, loading } = useDataProvider(props, handleNavigate)

/** 切换视图 */
function handleNavigate(view: DataView) {
  router.replace({ query: { id: props.surveyId, tab: 'data', view } })
}

/** 切换视图，由侧边导航触发 */
function handleSelect(key: string) {
  handleNavigate(key as DataView)
}

// 页面会被缓存，只响应详情页内的路由变化
watch(
  () => [route.name, route.query.view] as const,
  ([name, view]) => {
    if (name === 'SurveyDetail') {
      viewKey.value = typeof view === 'string' ? view : undefined
    }
  },
  { immediate: true }
)

/** 初始化 */
onMounted(load)
</script>

<template>
  <div class="h-full flex bg-[var(--el-bg-color)]">
    <SurveyDetailViewNav :active="active.key" :items="views" @select="handleSelect" />
    <div v-loading="loading" class="h-full min-w-0 flex-1 flex flex-col">
      <ElResult v-if="failed" icon="error" title="数据加载失败">
        <template #extra><ElButton @click="load">重试</ElButton></template>
      </ElResult>
      <template v-else-if="!loading">
        <div class="flex-none border-b border-[var(--el-border-color-lighter)] px-16px py-10px">
          <span class="text-15px font-600">{{ active.label }}</span>
        </div>
        <div class="min-h-0 flex-1 overflow-auto">
          <!-- 交叉分析有频率限制，切换视图时保留结果 -->
          <KeepAlive include="SurveyDataCross">
            <component :is="active.component" :key="active.key" />
          </KeepAlive>
        </div>
      </template>
    </div>
  </div>
</template>
