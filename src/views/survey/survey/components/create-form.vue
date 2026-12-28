<!-- 新增问卷弹窗：空白创建 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { SurveyCreateReqVO } from '@/api/survey/survey'

import { createSurvey } from '@/api/survey/survey'

import BaseFields from './base-fields.vue'

defineOptions({ name: 'SurveyCreateForm' })

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const formLoading = ref(false)

const defaultData: Partial<SurveyCreateReqVO> = {
  title: '',
  description: '',
  groupId: undefined,
  anonymous: false
}
const formData = ref<Partial<SurveyCreateReqVO>>({ ...defaultData })
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(groupId?: number) {
  resetForm()
  formData.value.groupId = groupId
  dialogVisible.value = true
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
    id = await createSurvey(formData.value as SurveyCreateReqVO)
    message.success('操作成功')
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
  // 进入设计页
  await push({ name: 'SurveyDetail', params: { id }, query: { tab: 'design' } })
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开新增问卷弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="新增问卷" width="600" destroy-on-close>
    <ElForm ref="formRef" v-loading="formLoading" :model="formData" label-width="100px">
      <BaseFields v-model="formData" />
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
