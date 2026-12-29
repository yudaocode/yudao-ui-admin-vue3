<!-- 培训计划学员退班表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsPlanUserQuitReqVO } from '@/api/lms/plan/user'

import { quitPlanUser } from '@/api/lms/plan/user'

defineOptions({ name: 'LmsPlanUserQuitForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<LmsPlanUserQuitReqVO> = {
  id: undefined,
  reason: ''
}
const formData = ref<Partial<LmsPlanUserQuitReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  reason: [{ required: true, whitespace: true, message: '退班原因不能为空', trigger: 'blur' }]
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
    await quitPlanUser(formData.value as LmsPlanUserQuitReqVO)
    message.success('退班成功')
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
  <Dialog v-model="dialogVisible" title="学员退班" width="520">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="退班原因" prop="reason">
        <ElInput
          v-model="formData.reason"
          :rows="4"
          maxlength="255"
          placeholder="请输入退班原因"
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
