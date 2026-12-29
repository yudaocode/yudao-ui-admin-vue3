<!-- 批量移动试题的表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamQuestionUpdateBankReqVO } from '@/api/exam/question'

import { updateQuestionBankList } from '@/api/exam/question'
import { cloneDeep } from '@/utils'
import { ExamBankSelect } from '@/views/exam/bank/components'

defineOptions({ name: 'ExamQuestionMoveForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<ExamQuestionUpdateBankReqVO> = { ids: [], bankId: undefined }
const formData = ref<Partial<ExamQuestionUpdateBankReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules<ExamQuestionUpdateBankReqVO>>({
  bankId: [{ required: true, message: '目标题库不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(ids: number[]) {
  resetForm()
  formData.value.ids = [...ids]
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
    await updateQuestionBankList(formData.value as ExamQuestionUpdateBankReqVO)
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
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="移动题库" width="500">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="试题数量">{{ formData.ids?.length ?? 0 }} 道</ElFormItem>
      <ElFormItem label="目标题库" prop="bankId">
        <ExamBankSelect v-if="dialogVisible" v-model="formData.bankId" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
