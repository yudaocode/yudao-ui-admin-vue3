<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { AfterSaleDetailRespVO, AfterSaleDisagreeReqVO } from '@/api/mall/trade/after-sale'

import { disagreeAfterSale } from '@/api/mall/trade/after-sale'

defineOptions({ name: 'AfterSaleDisagreeForm' })
const emit = defineEmits<{ success: [value: boolean] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<AfterSaleDisagreeReqVO>>({
  id: undefined, // 售后订单编号
  auditReason: '' // 审批备注
})
const formRules = reactive<FormRules<AfterSaleDisagreeReqVO>>({
  auditReason: [{ required: true, message: '审批备注不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(row: Partial<AfterSaleDetailRespVO>) {
  resetForm()
  // 设置数据
  formData.value.id = row.id
  formData.value.auditReason = row.auditReason || ''
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = unref(formData)
    await disagreeAfterSale(data as AfterSaleDisagreeReqVO)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    emit('success', true)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined, // 售后订单编号
    auditReason: '' // 审批备注
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="拒绝售后" width="45%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="审批备注" prop="auditReason">
        <el-input
          v-model="formData.auditReason"
          :rows="3"
          placeholder="请输入审批备注"
          type="textarea"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
