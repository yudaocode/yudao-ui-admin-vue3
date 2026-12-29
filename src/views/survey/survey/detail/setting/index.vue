<!-- 详情页：问卷设置 -->
<script lang="ts" setup>
import type { SurveyRespVO } from '@/api/survey/survey'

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

const VIEWS = ['collect', 'quota', 'evaluation', 'query', 'webhook'] as const // 合法的设置项

const active = computed(() => VIEWS.find((item) => item === props.view) ?? 'collect')
const { dirty, failed, load, loading, readonly, setting } = useSettingProvider(
  () => props.survey,
  (draftChanged) => emit('saved', draftChanged),
  { loadDraft: true }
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
    <!-- 侧边导航：选中项由地址决定，切换被取消时保持原样 -->
    <nav
      class="w-150px flex-none border-r border-r-[var(--el-border-color-lighter)] border-r-solid px-8px py-12px"
    >
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'collect'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'collect')"
      >
        <Icon icon="ep:setting" :size="15" />
        收集设置
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'quota'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'quota')"
      >
        <Icon icon="ep:tickets" :size="15" />
        名额与预约
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'evaluation'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'evaluation')"
      >
        <Icon icon="ep:data-analysis" :size="15" />
        测评计分
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'query'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'query')"
      >
        <Icon icon="ep:search" :size="15" />
        公开查询
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'webhook'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'webhook')"
      >
        <Icon icon="ep:connection" :size="15" />
        Webhook
      </button>
    </nav>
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
          <SettingCollect v-if="active === 'collect'" />
          <SettingQuota v-else-if="active === 'quota'" :question-key="questionKey" />
          <SettingEvaluation v-else-if="active === 'evaluation'" :question-key="questionKey" />
          <SettingShareQuery v-else-if="active === 'query'" />
          <SettingWebhook v-else-if="active === 'webhook'" />
        </div>
      </template>
    </div>
  </div>
</template>
