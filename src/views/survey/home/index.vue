<!-- 问卷首页 -->
<script lang="ts" setup>
import { checkPermi } from '@/utils/permission'
import {
  SurveyCreateAiForm,
  SurveyCreateForm,
  SurveyCreateTemplateForm,
  SurveyImportForm
} from '@/views/survey/survey/components'

import SurveyHomeCreate from './modules/create.vue'
import SurveyHomeRecent from './modules/recent.vue'
import SurveyHomeSummary from './modules/summary.vue'
import SurveyHomeTodo from './modules/todo.vue'
import SurveyHomeTrend from './modules/trend.vue'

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
      <ElCol :lg="16" :md="24">
        <div class="flex flex-col gap-16px">
          <SurveyHomeTrend />
          <SurveyHomeRecent @create="createFormRef?.open()" />
        </div>
      </ElCol>
      <ElCol :lg="8" :md="24" class="lt-lg:mt-16px">
        <div class="flex flex-col gap-16px">
          <SurveyHomeCreate
            v-if="checkPermi(['survey:survey:create'])"
            @create="createFormRef?.open()"
            @create-template="(template) => createTemplateFormRef?.open({ template })"
            @create-ai="createAiFormRef?.open()"
            @import="importFormRef?.open()"
          />
          <SurveyHomeTodo />
        </div>
      </ElCol>
    </ElRow>
  </div>

  <!-- 表单弹窗：新增问卷 -->
  <SurveyCreateForm ref="createFormRef" />
  <!-- 表单弹窗：从模板创建 -->
  <SurveyCreateTemplateForm ref="createTemplateFormRef" />
  <!-- 表单弹窗：AI 生成问卷 -->
  <SurveyCreateAiForm ref="createAiFormRef" />
  <!-- 导入弹窗 -->
  <SurveyImportForm ref="importFormRef" />
</template>
