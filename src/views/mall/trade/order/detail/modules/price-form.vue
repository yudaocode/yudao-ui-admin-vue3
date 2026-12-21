<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TradeOrderDetailRespVO, TradeOrderUpdatePriceReqVO } from '@/api/mall/trade/order'

import { updateOrderPrice } from '@/api/mall/trade/order'
import { cloneDeep, yuanToFen, formatFenToYuan, fenToYuan, formatYuan } from '@/utils'

defineOptions({ name: 'OrderUpdatePriceForm' })
const emit = defineEmits<{ success: [value: boolean] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<
  Partial<TradeOrderUpdatePriceReqVO> & {
    adjustPrice: number
    payPrice: string
    newPayPrice: string
  }
>({
  id: undefined, // 订单编号
  adjustPrice: 0, // 订单调价
  payPrice: '', // 应付金额(总)
  newPayPrice: '' // 调价后应付金额(总)
})
watch(
  () => formData.value.adjustPrice,
  (adjustPrice) => {
    const numMatch = formData.value.payPrice.match(/\d+(\.\d+)?/)
    if (numMatch) {
      const payPriceNum = parseFloat(numMatch[0])
      formData.value.newPayPrice = formatYuan(payPriceNum + adjustPrice) + '元'
    }
  }
)

const formRules = reactive<FormRules>({
  adjustPrice: [{ required: true, message: '订单调价价格不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(row: TradeOrderDetailRespVO) {
  resetForm()
  formData.value.id = row.id!
  // 设置数据
  formData.value.adjustPrice = fenToYuan(row.adjustPrice!)
  formData.value.payPrice = formatFenToYuan(row.payPrice!) + '元'
  formData.value.newPayPrice = formData.value.payPrice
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
    const { payPrice: _payPrice, newPayPrice: _newPayPrice, ...data } = cloneDeep(unref(formData))
    data.adjustPrice = yuanToFen(data.adjustPrice)
    await updateOrderPrice(data as TradeOrderUpdatePriceReqVO)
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
    adjustPrice: 0, // 订单调价
    payPrice: '', // 应付金额(总)
    newPayPrice: '' // 调价后应付金额(总)
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="订单调价" width="25%">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="应付金额(总)">
        <ElInput v-model="formData.payPrice" disabled />
      </ElFormItem>
      <ElFormItem label="订单调价" prop="adjustPrice">
        <ElInputNumber v-model="formData.adjustPrice" :precision="2" :step="0.1" class="w-100%" />
        <ElTag class="ml-10px" type="warning">订单调价。 正数，加价；负数，减价</ElTag>
      </ElFormItem>
      <ElFormItem label="调价后">
        <ElInput v-model="formData.newPayPrice" disabled />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
