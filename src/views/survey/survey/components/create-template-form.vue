<!-- 从模板创建问卷弹窗 -->
<script lang="ts" setup>
// TODO @AI：为什么这个是公用组件噢？
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveyCreateFromTemplateReqVO } from '@/api/survey/survey'
import type { SurveyTemplateRespVO } from '@/api/survey/template'

import { createSurveyFromTemplate } from '@/api/survey/survey'

import BaseFields from './base-fields.vue'
import SurveyCreateTemplate from './create-template.vue'

defineOptions({ name: 'SurveyCreateTemplateForm' })

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const formLoading = ref(false)

const defaultData: Partial<SurveyCreateFromTemplateReqVO> = {
  templateId: undefined,
  title: '',
  groupId: undefined
}
const formData = ref<Partial<SurveyCreateFromTemplateReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<SurveyCreateFromTemplateReqVO>>({
  templateId: [{ required: true, message: '问卷模板不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const template = ref<SurveyTemplateRespVO>()
const templateFixed = ref(false) // 打开时已指定模板，只展示名称，不能更换

/** 打开弹窗 */
function open(options: { groupId?: number; template?: SurveyTemplateRespVO } = {}) {
  resetForm()
  formData.value.groupId = options.groupId
  templateFixed.value = !!options.template
  handleTemplateChange(options.template)
  dialogVisible.value = true
}

/** 选中模板，并带入标题 */
function handleTemplateChange(value?: SurveyTemplateRespVO) {
  if (!value) {
    return
  }
  template.value = value
  formData.value.templateId = value.id
  formData.value.title = value.name
  formRef.value?.clearValidate()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  let id: number
  formLoading.value = true
  try {
    // 提交请求
    id = await createSurveyFromTemplate(formData.value as SurveyCreateFromTemplateReqVO)
    message.success('操作成功')
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
  // 进入设计页
  await push({ name: 'SurveyDetail', query: { id, tab: 'design' } })
}

/** 重置表单 */
function resetForm() {
  template.value = undefined
  templateFixed.value = false
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开从模板创建弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="从模板创建" width="680" destroy-on-close>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="问卷模板" prop="templateId">
        <span v-if="templateFixed">{{ template?.name }}</span>
        <SurveyCreateTemplate
          v-else
          :model-value="template"
          @update:model-value="handleTemplateChange"
        />
      </ElFormItem>
      <BaseFields v-model="formData" :fields="['title', 'groupId']" />
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
