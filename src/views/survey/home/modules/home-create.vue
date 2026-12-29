<!-- 问卷首页快捷创建 -->
<script lang="ts" setup>
// TODO @AI：按照风格，是不是前缀都要去掉噢；
import type { SurveyTemplateRespVO } from '@/api/survey/template'

import { getSimpleSurveyTemplateList } from '@/api/survey/template'
import { SurveyTemplateTypeEnum } from '@/utils/constants'

import SurveyHomePanel from './home-panel.vue'
import { useHomeLoad } from './use-home-load'

defineOptions({ name: 'SurveyHomeCreate' })
const emit = defineEmits<{
  create: [] // 空白创建
  'create-ai': [] // AI 生成
  'create-template': [template?: SurveyTemplateRespVO] // 从模板创建，未传模板时由用户选择
  import: [] // 导入 JSON
}>()

const { push, hasRoute } = useRouter()

const templates = ref<SurveyTemplateRespVO[]>([])
const {
  loading,
  failed,
  load: loadTemplates
} = useHomeLoad(
  () => getSimpleSurveyTemplateList(SurveyTemplateTypeEnum.SURVEY, 6),
  (data) => {
    templates.value = data
  }
)
</script>

<template>
  <SurveyHomePanel title="快捷创建" :loading="loading" :failed="failed" @retry="loadTemplates">
    <template #extra>
      <ElButton
        v-if="hasRoute('SurveyTemplate')"
        link
        type="primary"
        @click="push({ name: 'SurveyTemplate' })"
      >
        模板库
      </ElButton>
    </template>
    <div class="grid grid-cols-2 gap-10px">
      <ElButton class="!m-0 !h-40px" @click="emit('create')">
        <Icon icon="ep:document-add" class="mr-6px" />
        空白问卷
      </ElButton>
      <ElButton class="!m-0 !h-40px" @click="emit('create-template')">
        <Icon icon="ep:collection" class="mr-6px" />
        选择模板
      </ElButton>
      <ElButton class="!m-0 !h-40px" @click="emit('create-ai')">
        <Icon icon="ep:magic-stick" class="mr-6px" />
        AI 生成
      </ElButton>
      <ElButton class="!m-0 !h-40px" @click="emit('import')">
        <Icon icon="ep:upload" class="mr-6px" />
        导入 JSON
      </ElButton>
    </div>
    <div v-if="templates.length > 0" class="mt-16px">
      <div class="mb-4px text-13px text-[var(--el-text-color-secondary)]">精选模板</div>
      <div
        v-for="item in templates"
        :key="item.id"
        class="flex items-center gap-10px border-b border-[var(--el-border-color-lighter)] py-8px last:border-b-0"
      >
        <span class="min-w-0 flex-1 truncate text-14px" :title="item.name">{{ item.name }}</span>
        <span class="text-12px text-[var(--el-text-color-secondary)]">
          {{ item.questionCount }} 题
        </span>
        <ElButton link type="primary" @click="emit('create-template', item)">使用</ElButton>
      </div>
    </div>
  </SurveyHomePanel>
</template>
