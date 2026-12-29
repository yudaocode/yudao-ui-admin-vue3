<!-- 问卷首页 -->
<script lang="ts" setup>
import { checkPermi } from '@/utils/permission'
import {
  SurveyCreateAiForm,
  SurveyCreateForm,
  SurveyCreateTemplateForm,
  SurveyImportForm
} from '@/views/survey/survey/components'

import SurveyHomeCreate from './modules/home-create.vue'
import SurveyHomeRecent from './modules/home-recent.vue'
import SurveyHomeSummary from './modules/home-summary.vue'
import SurveyHomeTodo from './modules/home-todo.vue'
import SurveyHomeTrend from './modules/home-trend.vue'

defineOptions({ name: 'SurveyHome' })

const createFormRef = ref<InstanceType<typeof SurveyCreateForm>>()
const createTemplateFormRef = ref<InstanceType<typeof SurveyCreateTemplateForm>>()
const createAiFormRef = ref<InstanceType<typeof SurveyCreateAiForm>>()
const importFormRef = ref<InstanceType<typeof SurveyImportForm>>()
</script>

<template>
  <div>
    <SurveyHomeSummary />
    <ElRow :gutter="16" class="mt-16px">
      <ElCol :lg="16" :md="24" class="flex flex-col gap-16px">
        <SurveyHomeTrend class="!h-auto" />
        <SurveyHomeRecent class="!h-auto" @create="createFormRef?.open()" />
      </ElCol>
      <ElCol :lg="8" :md="24" class="flex flex-col gap-16px lt-lg:mt-16px">
        <SurveyHomeCreate
          v-if="checkPermi(['survey:survey:create'])"
          class="!h-auto"
          @create="createFormRef?.open()"
          @create-template="(template) => createTemplateFormRef?.open({ template })"
          @create-ai="createAiFormRef?.open()"
          @import="importFormRef?.open()"
        />
        <SurveyHomeTodo class="!h-auto" />
      </ElCol>
    </ElRow>
  </div>

  <!-- 创建弹窗 -->
  <!-- TODO @AI：按照代码规范，是不是每个一个噢？ -->
  <SurveyCreateForm ref="createFormRef" />
  <SurveyCreateTemplateForm ref="createTemplateFormRef" />
  <SurveyCreateAiForm ref="createAiFormRef" />
  <SurveyImportForm ref="importFormRef" />
</template>
