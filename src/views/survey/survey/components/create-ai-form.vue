<!-- AI 生成问卷弹窗 -->
<script lang="ts" setup>
// TODO @AI：为什么这个是公用组件噢？
import type { FormInstance } from 'element-plus'

import type { SurveyCreateReqVO } from '@/api/survey/survey'
import type { SurveyQuestion } from '@/api/survey/types'

import { createSurvey } from '@/api/survey/survey'
import { SurveyAiGenerate } from '@/views/survey/components/designer/dialogs'
import { createSchema } from '@/views/survey/components/schema'

import BaseFields from './base-fields.vue'

defineOptions({ name: 'SurveyCreateAiForm' })

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const formLoading = ref(false)

const generateRef = ref<InstanceType<typeof SurveyAiGenerate>>()
const generating = ref(false) // 是否正在生成题目
const defaultData: Partial<SurveyCreateReqVO> = {
  title: '',
  description: '',
  groupId: undefined,
  anonymous: false
}
const formData = ref<Partial<SurveyCreateReqVO>>({ ...defaultData })
const formRef = ref<FormInstance>()
const questions = ref<SurveyQuestion[]>([]) // AI 生成的题目

/** 打开弹窗 */
function open(groupId?: number) {
  resetForm()
  formData.value.groupId = groupId
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  if (questions.value.length === 0) {
    message.warning('请先生成题目')
    return
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  let id: number
  formLoading.value = true
  try {
    // 提交请求
    id = await createSurvey({
      ...(formData.value as SurveyCreateReqVO),
      content: createSchema(questions.value)
    })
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
  generating.value = false
  questions.value = []
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开 AI 生成问卷弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    title="AI 生成问卷"
    width="680"
    destroy-on-close
    @close="generateRef?.cancel()"
  >
    <ElForm ref="formRef" v-loading="formLoading" :model="formData" label-width="100px">
      <ElFormItem label="问卷需求" required>
        <SurveyAiGenerate ref="generateRef" v-model="questions" v-model:loading="generating" />
      </ElFormItem>
      <BaseFields v-model="formData" :description-rows="2" />
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading || generating" type="primary" @click="submitForm"
        >确 定</ElButton
      >
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
