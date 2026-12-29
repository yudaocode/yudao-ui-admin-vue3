<!-- 详情页：数据 -->
<script lang="ts" setup>
import type { DataView } from './utils'
import type { SurveyRespVO } from '@/api/survey/survey'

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
  view?: string // 当前视图
}>()
const emit = defineEmits<{ select: [view: DataView] }>()

const VIEW_TITLES: Record<DataView, string> = {
  overview: '概览',
  answer: '答卷',
  statistics: '分题统计',
  cross: '交叉分析',
  evaluation: '测评'
}

const active = computed(
  () => (Object.keys(VIEW_TITLES) as DataView[]).find((item) => item === props.view) ?? 'overview'
)
const { failed, load, loading } = useDataProvider(props, (view) => emit('select', view))

/** 初始化 */
onMounted(load)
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
          active === 'overview'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'overview')"
      >
        <Icon icon="ep:data-line" :size="15" />
        概览
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'answer'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'answer')"
      >
        <Icon icon="ep:document" :size="15" />
        答卷
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'statistics'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'statistics')"
      >
        <Icon icon="ep:histogram" :size="15" />
        分题统计
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'cross'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'cross')"
      >
        <Icon icon="ep:grid" :size="15" />
        交叉分析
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
        测评
      </button>
    </nav>
    <div v-loading="loading" class="h-full min-w-0 flex-1 flex flex-col">
      <ElResult v-if="failed" icon="error" title="数据加载失败">
        <template #extra><ElButton @click="load">重试</ElButton></template>
      </ElResult>
      <template v-else-if="!loading">
        <div class="flex-none border-b border-[var(--el-border-color-lighter)] px-16px py-10px">
          <span class="text-15px font-600">{{ VIEW_TITLES[active] }}</span>
        </div>
        <div class="min-h-0 flex-1 overflow-auto">
          <!-- 交叉分析有频率限制，切换视图时保留结果 -->
          <KeepAlive include="SurveyDataCross">
            <DataOverview v-if="active === 'overview'" />
            <DataAnswer v-else-if="active === 'answer'" />
            <DataStatistics v-else-if="active === 'statistics'" />
            <DataCross v-else-if="active === 'cross'" />
            <DataEvaluation v-else-if="active === 'evaluation'" />
          </KeepAlive>
        </div>
      </template>
    </div>
  </div>
</template>
