<!-- 退回重阅表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamMarkReturnReqVO } from '@/api/exam/mark'

import { returnMarkAnswer } from '@/api/exam/mark'

defineOptions({ name: 'ExamMarkReturnForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<ExamMarkReturnReqVO> = {
  answerId: undefined,
  reason: '',
  releaseMarker: false
}
const formData = ref<Partial<ExamMarkReturnReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  reason: [
    { required: true, whitespace: true, message: '退回原因不能为空', trigger: 'blur' },
    { max: 500, message: '退回原因长度不能超过 500 个字符', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(answerId: number) {
  resetForm()
  formData.value.answerId = answerId
  dialogVisible.value = true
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
    await returnMarkAnswer(formData.value as ExamMarkReturnReqVO)
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="退回重阅" width="500">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="退回原因" prop="reason">
        <ElInput
          v-model="formData.reason"
          :rows="3"
          maxlength="500"
          placeholder="请输入退回原因"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="领卷池" prop="releaseMarker">
        <template #label>
          <Tooltip message="不勾选时，保留原阅卷人重新评阅" title="领卷池" />
        </template>
        <ElCheckbox v-model="formData.releaseMarker">同时退回领卷池</ElCheckbox>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
