<!-- 证书撤销表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCertificateRevokeReqVO } from '@/api/lms/certificate'

import { revokeCertificate } from '@/api/lms/certificate'

defineOptions({ name: 'LmsCertificateRevokeForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<LmsCertificateRevokeReqVO> = {
  id: undefined,
  reason: ''
}
const formData = ref<Partial<LmsCertificateRevokeReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  reason: [{ required: true, whitespace: true, message: '撤销原因不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(id: number) {
  resetForm()
  formData.value.id = id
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
    await revokeCertificate(formData.value as LmsCertificateRevokeReqVO)
    message.success('撤销成功')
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
  <Dialog v-model="dialogVisible" title="撤销证书" width="520">
    <ElAlert
      :closable="false"
      class="!mb-16px"
      show-icon
      title="撤销后证书不能打印，验真页显示已撤销"
      type="warning"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="撤销原因" prop="reason">
        <ElInput
          v-model="formData.reason"
          :rows="4"
          maxlength="200"
          placeholder="请输入撤销原因"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
