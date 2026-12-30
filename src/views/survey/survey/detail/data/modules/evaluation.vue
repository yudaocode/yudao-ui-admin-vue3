<!-- 数据：测评 -->
<script lang="ts" setup>
import type { SurveyStatisticsEvaluationRespVO } from '@/api/survey/statistics'

import { getSurveyStatisticsEvaluation } from '@/api/survey/statistics'
import { canWriteSurvey } from '@/views/survey/utils'

import { useDataContext } from '../use-data-context'
import DataEvaluationStat from './evaluation-stat.vue'

defineOptions({ name: 'SurveyDataEvaluation' })

const router = useRouter()
const { evaluationEnabled, survey, surveyId } = useDataContext()

const loading = ref(false)
const failed = ref(false)
const data = ref<SurveyStatisticsEvaluationRespVO>()

/** 查询 */
async function getData() {
  loading.value = true
  failed.value = false
  try {
    data.value = await getSurveyStatisticsEvaluation({ surveyId: surveyId.value })
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getData)
</script>

<template>
  <div v-loading="loading" class="min-h-240px p-16px">
    <ElResult v-if="failed" icon="error" title="测评统计加载失败">
      <template #extra><ElButton @click="getData">重试</ElButton></template>
    </ElResult>
    <template v-else-if="data">
      <ElEmpty
        v-if="data.count === 0 && !evaluationEnabled"
        description="当前问卷没有启用测评。启用计分并重新发布后，可以查看得分、等级与维度得分率"
      >
        <ElButton
          v-if="canWriteSurvey(survey.permissionLevel)"
          type="primary"
          @click="router.replace({ query: { id: survey.id, tab: 'setting', view: 'evaluation' } })"
        >
          去设置测评
        </ElButton>
      </ElEmpty>
      <ElEmpty v-else-if="data.count === 0" description="还没有带测评结果的答卷" />
      <DataEvaluationStat v-else :data="data" :title="survey.title" />
    </template>
  </div>
</template>
