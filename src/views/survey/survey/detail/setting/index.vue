<!-- 详情页：问卷设置 -->
<script lang="ts" setup>
import type { SurveyRespVO } from '@/api/survey/survey'

import SurveyDetailViewNav from '../modules/view-nav.vue'
import { useSettingProvider } from '../use-setting-context'
import SettingCollect from './modules/collect.vue'
import SettingEvaluation from './modules/evaluation.vue'
import SettingShareQuery from './modules/query.vue'
import SettingQuota from './modules/quota.vue'
import SettingWebhook from './modules/webhook.vue'

defineOptions({ name: 'SurveyDetailSetting' })
const props = defineProps<{
  survey: SurveyRespVO
  questionKey?: string // 需要定位的题目
  view?: string // 当前设置项
}>()
const emit = defineEmits<{
  saved: [draftChanged: boolean]
  select: [view: string]
}>()

// TODO @AI：我们项目里，一般是 json 么？还是 html 直接写噢？
const views = [
  { key: 'collect', label: '收集设置', icon: 'ep:setting', component: SettingCollect },
  { key: 'quota', label: '名额与预约', icon: 'ep:tickets', component: SettingQuota },
  { key: 'evaluation', label: '测评计分', icon: 'ep:data-analysis', component: SettingEvaluation },
  { key: 'query', label: '公开查询', icon: 'ep:search', component: SettingShareQuery },
  { key: 'webhook', label: 'Webhook', icon: 'ep:connection', component: SettingWebhook }
]
const active = computed(() => views.find((item) => item.key === props.view) ?? views[0])
const { dirty, failed, load, loading, readonly, setting } = useSettingProvider(
  () => props.survey,
  (draftChanged) => emit('saved', draftChanged)
)

/** 是否有未保存的修改 */
function isDirty() {
  return dirty.value
}

/** 初始化 */
onMounted(load)

/** 供父组件判断未保存的修改 */
defineExpose({ isDirty })
</script>

<template>
  <div class="h-full flex bg-[var(--el-bg-color)]">
    <SurveyDetailViewNav
      :active="active.key"
      :items="views"
      @select="(key) => emit('select', key)"
    />
    <div v-loading="loading" class="h-full min-w-0 flex-1 flex flex-col">
      <ElResult v-if="failed" icon="error" title="设置加载失败">
        <template #extra><ElButton @click="load">重试</ElButton></template>
      </ElResult>
      <template v-else-if="setting">
        <ElAlert
          v-if="readonly"
          type="info"
          show-icon
          :closable="false"
          title="您没有编辑权限，仅可查看设置"
          class="flex-none"
        />
        <div class="min-h-0 flex-1">
          <component :is="active.component" :key="active.key" :question-key="questionKey" />
        </div>
      </template>
    </div>
  </div>
</template>
