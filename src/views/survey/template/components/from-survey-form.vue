<!-- 从问卷保存为模板、主题或常用题组 -->
<script lang="ts" setup>
// TODO @AI：为什么这个是公用组件噢？
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveyTemplateFromSurveyOptions } from './types'

import type { SurveyRespVO } from '@/api/survey/survey'
import type { SurveyTemplateCreateFromSurveyReqVO } from '@/api/survey/template'
import type { SurveyQuestionOption } from '@/views/survey/utils'

import { getSurveyDraft, getSurveyPage } from '@/api/survey/survey'
import { createSurveyTemplateFromSurvey } from '@/api/survey/template'
import { DICT_TYPE, SurveyViewTypeEnum, SurveyTemplateTypeEnum } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { parseSchema } from '@/views/survey/components/schema'
import { canWriteSurvey, getQuestionOptions } from '@/views/survey/utils'

defineOptions({ name: 'SurveyTemplateFromSurveyForm' })
const emit = defineEmits<{ success: [] }>()

const TITLES: Record<number, string> = {
  [SurveyTemplateTypeEnum.SURVEY]: '存为问卷模板',
  [SurveyTemplateTypeEnum.THEME]: '存为主题皮肤',
  [SurveyTemplateTypeEnum.QUESTION]: '存为常用题组'
}

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const surveyLoading = ref(false)
const surveyFixed = ref(false) // 从问卷入口打开时不能更换来源
const surveys = ref<SurveyRespVO[]>([])
const questions = ref<SurveyQuestionOption[]>([])
const formData = ref<Partial<SurveyTemplateCreateFromSurveyReqVO>>({})
const isQuestion = computed(() => formData.value.type === SurveyTemplateTypeEnum.QUESTION)
const formRules = reactive<FormRules<SurveyTemplateCreateFromSurveyReqVO>>({
  surveyId: [{ required: true, message: '来源问卷不能为空', trigger: 'change' }],
  name: [
    { required: true, whitespace: true, message: '名称不能为空', trigger: 'blur' },
    { max: 100, message: '名称长度不能超过 100 个字符', trigger: 'blur' }
  ],
  category: [{ required: true, message: '分类不能为空', trigger: 'change' }],
  questionKeys: [{ required: true, type: 'array', message: '请选择题目', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 搜索可编辑的问卷 */
async function handleSearchSurvey(title: string) {
  surveyLoading.value = true
  try {
    const data = await getSurveyPage({
      pageNo: 1,
      pageSize: 50,
      viewType: SurveyViewTypeEnum.ALL,
      title: title || undefined
    })
    surveys.value = data.list.filter((item) => canWriteSurvey(item.permissionLevel))
  } finally {
    surveyLoading.value = false
  }
}

/** 加载来源问卷的题目 */
async function handleSurveyChange() {
  formData.value.questionKeys = []
  questions.value = []
  if (!isQuestion.value || !formData.value.surveyId) {
    return
  }
  formLoading.value = true
  try {
    const draft = await getSurveyDraft(formData.value.surveyId)
    questions.value = getQuestionOptions(parseSchema(draft.content))
  } finally {
    formLoading.value = false
  }
}

/** 打开表单 */
async function open(options: SurveyTemplateFromSurveyOptions) {
  surveyFixed.value = !!options.surveyId
  surveys.value = []
  formData.value = {
    type: options.type,
    surveyId: options.surveyId,
    name: options.name?.slice(0, 100) ?? '',
    category: undefined,
    questionKeys: []
  }
  formRef.value?.clearValidate()
  dialogVisible.value = true
  await (surveyFixed.value ? handleSurveyChange() : handleSearchSurvey(''))
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const { questionKeys, ...data } = formData.value as SurveyTemplateCreateFromSurveyReqVO
    await createSurveyTemplateFromSurvey(isQuestion.value ? { ...data, questionKeys } : data)
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="TITLES[formData.type ?? 1]" width="560">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem v-if="!surveyFixed" label="来源问卷" prop="surveyId">
        <ElSelect
          v-model="formData.surveyId"
          filterable
          remote
          :remote-method="handleSearchSurvey"
          :loading="surveyLoading"
          placeholder="输入标题搜索"
          class="!w-full"
          @change="handleSurveyChange"
        >
          <ElOption v-for="item in surveys" :key="item.id" :label="item.title" :value="item.id" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="名称" prop="name">
        <ElInput v-model="formData.name" maxlength="100" placeholder="请输入名称" />
      </ElFormItem>
      <ElFormItem
        v-if="formData.type === SurveyTemplateTypeEnum.SURVEY"
        label="分类"
        prop="category"
      >
        <ElSelect v-model="formData.category" placeholder="请选择分类" class="!w-full">
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.SURVEY_TEMPLATE_CATEGORY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="isQuestion" label="题目" prop="questionKeys">
        <ElSelect
          v-model="formData.questionKeys"
          multiple
          :multiple-limit="100"
          filterable
          placeholder="请选择题目"
          class="!w-full"
        >
          <ElOption
            v-for="item in questions"
            :key="item.key"
            :label="item.label"
            :value="item.key"
          />
        </ElSelect>
      </ElFormItem>
      <div class="pl-90px text-12px leading-20px text-[var(--el-text-color-secondary)]">
        保存的是当前草稿的副本，之后修改问卷不影响模板。访问密码、名单、Webhook 和名额不会带入模板。
      </div>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
