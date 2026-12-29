<!-- 问卷内容只读查看：供没有编辑权限的协作者使用 -->
<script lang="ts" setup>
import type { SurveyDraftRespVO } from '@/api/survey/survey'
import type { SurveySchema } from '@/api/survey/types'

import { getSurveyDraft } from '@/api/survey/survey'
import { getAreaTree } from '@/api/system/area'
import { SurveyPaginationModeEnum } from '@/utils/constants'
import { parseSchema } from '@/views/survey/components/schema'
import { SurveyRenderer } from '@/views/survey/components/widgets'

defineOptions({ name: 'SurveyDesignReadonly' })
const props = defineProps<{
  surveyId: number
}>()

const loading = ref(false)
const failed = ref(false)
const draft = ref<SurveyDraftRespVO>()
const schema = ref<SurveySchema>()

/** 加载问卷内容，单页展示全部题目 */
async function handleLoad() {
  loading.value = true
  failed.value = false
  try {
    draft.value = await getSurveyDraft(props.surveyId)
    const content = parseSchema(draft.value.content)
    schema.value = {
      ...content,
      style: { ...content.style, paginationMode: SurveyPaginationModeEnum.SINGLE }
    }
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

watch(() => props.surveyId, handleLoad, { immediate: true })
</script>

<template>
  <div v-loading="loading" class="h-full flex flex-col">
    <ElAlert
      type="info"
      show-icon
      :closable="false"
      title="您没有编辑权限，仅可查看问卷内容"
      class="flex-none"
    />
    <ElResult v-if="failed" icon="error" title="问卷内容加载失败">
      <template #extra><ElButton @click="handleLoad">重试</ElButton></template>
    </ElResult>
    <div v-else-if="draft && schema" class="min-h-0 flex-1 overflow-auto">
      <ElEmpty v-if="schema.questions.length === 0" description="问卷还没有题目" />
      <SurveyRenderer
        v-else
        mode="structure"
        :schema="schema"
        :title="draft.title"
        :description="draft.description"
        :anonymous="draft.anonymous"
        :quotas="[]"
        :server-time="Date.now()"
        :load-area-tree="getAreaTree"
      />
    </div>
  </div>
</template>
