<!-- 收付款单整单作废弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsPaymentRespVO, TmsPaymentVoidReqVO } from '@/api/tms/finance/payment'

import { getPayment, voidPayment } from '@/api/tms/finance/payment'
import { formatFenToYuan } from '@/utils/number'

defineOptions({ name: 'TmsPaymentVoidForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const payment = ref<TmsPaymentRespVO>()
const defaultData: Partial<TmsPaymentVoidReqVO> = { voidReason: undefined }
const formData = ref<Partial<TmsPaymentVoidReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  voidReason: [{ required: true, message: '作废原因不能为空', trigger: 'blur' }]
})

/** 打开表单 */
async function open(id: number) {
  resetForm()
  dialogVisible.value = true
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getPayment(id)
    if (!data) {
      message.error('收付款单不存在')
      dialogVisible.value = false
      return
    }
    payment.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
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
    await voidPayment(formData.value as TmsPaymentVoidReqVO)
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
  payment.value = undefined
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="作废收付款单" width="720px">
    <ElAlert
      :closable="false"
      class="!mb-16px"
      show-icon
      title="只能整单作废，作废后不能恢复；关联对账单的核销金额会同时扣回"
      type="error"
    />
    <ElTable :data="payment?.items || []" border class="mb-16px">
      <ElTableColumn align="center" label="对账单号" prop="statementNo" min-width="180" />
      <ElTableColumn align="right" label="扣回(元)" width="130">
        <template #default="{ row }">-{{ formatFenToYuan(row.amount) }}</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="已核销(元)" min-width="200">
        <template #default="{ row }">
          {{ formatFenToYuan(row.paidAmount) }} →
          {{ formatFenToYuan(row.paidAmount - row.amount) }}
        </template>
      </ElTableColumn>
    </ElTable>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="作废原因" prop="voidReason">
            <ElInput
              v-model="formData.voidReason"
              :rows="2"
              maxlength="255"
              placeholder="请输入作废原因"
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton
        :disabled="!payment || !formData.voidReason"
        :loading="formLoading"
        type="danger"
        @click="submitForm"
      >
        确认作废
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
