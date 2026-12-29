<!-- 课时人工核销表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsLessonRecordVerifyReqVO } from '@/api/lms/study/lesson-record'

import { verifyLessonRecord } from '@/api/lms/study/lesson-record'

defineOptions({ name: 'LmsLessonVerifyForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<LmsLessonRecordVerifyReqVO> = {
  enrollmentId: undefined,
  lessonId: undefined,
  reason: ''
}
const formData = ref<Partial<LmsLessonRecordVerifyReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  reason: [{ required: true, whitespace: true, message: '核销原因不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(enrollmentId: number, lessonId: number) {
  resetForm()
  formData.value.enrollmentId = enrollmentId
  formData.value.lessonId = lessonId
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
    await verifyLessonRecord(formData.value as LmsLessonRecordVerifyReqVO)
    message.success('核销成功')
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
  <Dialog v-model="dialogVisible" title="人工核销课时" width="520">
    <ElAlert
      :closable="false"
      class="!mb-16px"
      show-icon
      title="核销后课时直接记为完成，并重新计算课程与计划进度"
      type="warning"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="核销原因" prop="reason">
        <ElInput
          v-model="formData.reason"
          :rows="4"
          maxlength="255"
          placeholder="请输入核销原因"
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
