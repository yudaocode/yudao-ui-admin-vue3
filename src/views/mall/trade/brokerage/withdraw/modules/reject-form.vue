<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { BrokerageWithdrawRejectReqVO } from '@/api/mall/trade/brokerage/withdraw'

import { rejectBrokerageWithdraw } from '@/api/mall/trade/brokerage/withdraw'

const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref({
  id: undefined as number | undefined,
  auditReason: undefined as string | undefined
})
const formRules = reactive({
  auditReason: [{ required: true, message: '驳回原因不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.id = id
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef) {
    return
  }
  const valid = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as BrokerageWithdrawRejectReqVO
    await rejectBrokerageWithdraw(data)
    message.success('驳回成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    auditReason: undefined
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="审核" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="驳回原因" prop="auditReason">
        <el-input v-model="formData.auditReason" type="textarea" placeholder="请输入驳回原因" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
