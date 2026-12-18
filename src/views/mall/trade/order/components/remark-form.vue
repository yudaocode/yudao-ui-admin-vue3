<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TradeOrderDetailRespVO, TradeOrderRemarkReqVO } from '@/api/mall/trade/order'

import { updateOrderRemark } from '@/api/mall/trade/order'

defineOptions({ name: 'OrderUpdateRemarkForm' })
const emit = defineEmits<{ success: [value: boolean] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<TradeOrderRemarkReqVO>>({
  id: undefined, // 订单编号
  remark: '' // 订单备注
})
const formRules = reactive<FormRules<TradeOrderRemarkReqVO>>({
  remark: [{ required: true, message: '订单备注不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(row: TradeOrderDetailRespVO) {
  resetForm()
  // 设置数据
  formData.value.id = row.id
  formData.value.remark = row.remark || ''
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
    await updateOrderRemark(data as TradeOrderRemarkReqVO)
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
    id: undefined, // 订单编号
    remark: '' // 订单备注
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="商家备注" width="45%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="formData.remark"
          :rows="3"
          placeholder="请输入订单备注"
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
