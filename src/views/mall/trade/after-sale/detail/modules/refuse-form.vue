<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { AfterSaleRefuseReqVO } from '@/api/mall/trade/after-sale'

import { refuseAfterSale } from '@/api/mall/trade/after-sale'

defineOptions({ name: 'AfterSaleRefuseForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<AfterSaleRefuseReqVO> = {
  id: undefined,
  refuseMemo: ''
}
const formData = ref<Partial<AfterSaleRefuseReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<AfterSaleRefuseReqVO>>({
  refuseMemo: [{ required: true, whitespace: true, message: '收货备注不能为空', trigger: 'blur' }]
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
    await refuseAfterSale(formData.value as AfterSaleRefuseReqVO)
    message.success('操作成功')
    dialogVisible.value = false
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
  <Dialog v-model="dialogVisible" title="拒绝收货" width="45%">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="收货备注" prop="refuseMemo">
        <ElInput
          v-model="formData.refuseMemo"
          :rows="3"
          placeholder="请输入收货备注"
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
