<!-- 监考补时表单：只影响当前这份答卷 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  ExamMonitorAnswerRespVO,
  ExamMonitorExtendReqVO
} from '@/api/exam/examination/monitor'

import { extendAnswer } from '@/api/exam/examination/monitor'

defineOptions({ name: 'ExamMonitorExtendForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const nickname = ref('')
const defaultData: ExamMonitorExtendReqVO = { answerId: 0, minutes: 5, reason: '' }
const formData = ref<ExamMonitorExtendReqVO>({ ...defaultData })
const formRules = reactive<FormRules<ExamMonitorExtendReqVO>>({
  minutes: [{ required: true, message: '补时不能为空', trigger: 'blur' }],
  reason: [
    { required: true, message: '补时原因不能为空', trigger: 'blur' },
    { max: 200, message: '补时原因长度不能超过 200 个字符', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(row: ExamMonitorAnswerRespVO) {
  resetForm()
  nickname.value = row.nickname ?? ''
  formData.value = { ...defaultData, answerId: row.id }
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
    await extendAnswer(formData.value)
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
  <Dialog v-model="dialogVisible" title="补时" width="500">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="考生">{{ nickname }}</ElFormItem>
      <ElFormItem label="补时" prop="minutes">
        <template #label>
          <Tooltip message="单位：分钟" title="补时" />
        </template>
        <ElInputNumber
          v-model="formData.minutes"
          :max="180"
          :min="1"
          :precision="0"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem label="补时原因" prop="reason">
        <ElInput
          v-model="formData.reason"
          :maxlength="200"
          placeholder="请输入补时原因"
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
