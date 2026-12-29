<!-- 单个查询页 -->
<script lang="ts" setup>
import type { SurveyShareQueryRespVO } from '@/api/survey/share/query'

import { getSurveyShareQuery } from '@/api/survey/share/query'
import { getErrorMessage } from '@/config/axios/error'
import { SurveyPageShell, SurveyPanel } from '@/views/survey/components/form'

import SurveyShareQueryAnswerList from './answer-list.vue'

defineOptions({ name: 'SurveyShareQueryPage' })

const props = defineProps<{
  queryCode: string // 查询码
}>()

const loading = ref(true)
const failure = ref('') // 加载失败的原因
const info = shallowRef<SurveyShareQueryRespVO>()
let active = true // 页面是否仍在展示

/** 加载查询页 */
async function loadQuery() {
  loading.value = true
  failure.value = ''
  try {
    const data = await getSurveyShareQuery(props.queryCode)
    // 已切换到其它查询页时，不能改写新页面的标题
    if (!active) {
      return
    }
    info.value = data
    document.title = data.name
  } catch (error) {
    failure.value = getErrorMessage(error, '网络异常，请稍后重试')
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadQuery)

/** 卸载 */
onBeforeUnmount(() => {
  active = false
})
</script>

<template>
  <SurveyPageShell :survey-style="info?.style">
    <div v-if="loading" class="query-loading" role="status">查询页加载中</div>
    <SurveyPanel
      v-else-if="!info"
      icon="ep:warning-filled"
      title="查询页无法打开"
      :description="failure"
    >
      <ElButton class="mt-24px" type="primary" @click="loadQuery">重新加载</ElButton>
    </SurveyPanel>
    <div v-else class="query-page">
      <div class="query-page__header">
        <h1 class="query-page__title">{{ info.name }}</h1>
        <div v-if="info.surveyTitle" class="query-page__survey">{{ info.surveyTitle }}</div>
      </div>
      <SurveyShareQueryAnswerList :query-code="queryCode" :info="info" />
    </div>
  </SurveyPageShell>
</template>

<style lang="scss" scoped>
.query-loading {
  display: flex;
  height: 100%;
  color: var(--survey-text-secondary);
  align-items: center;
  justify-content: center;
}

.query-page {
  max-width: 832px;
  padding: 24px 16px 40px;
  margin: 0 auto;
  box-sizing: border-box;

  &__header {
    padding: 24px;
    text-align: center;
    background: var(--survey-surface);
    border-radius: 8px 8px 0 0;
  }

  &__title {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  &__survey {
    margin-top: 4px;
    color: var(--survey-text-secondary);
    overflow-wrap: anywhere;
  }
}

@media (width <= 640px) {
  .query-page {
    padding: 0;

    &__header {
      padding: 24px 16px 16px;
      border-radius: 0;
    }
  }
}
</style>
