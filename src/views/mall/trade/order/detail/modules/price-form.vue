<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TradeOrderDetailRespVO, TradeOrderUpdatePriceReqVO } from '@/api/mall/trade/order'

import { cloneDeep } from 'lodash-es'

import { updateOrderPrice } from '@/api/mall/trade/order'
import { convertToInteger, floatToFixed2, formatToFraction } from '@/utils'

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
/** 调价变化时，重算调价后应付金额 */
watch(
  () => formData.value.adjustPrice,
  (adjustPrice) => {
    const numMatch = formData.value.payPrice.match(/\d+(\.\d+)?/)
    if (numMatch) {
      const payPriceNum = parseFloat(numMatch[0])
      formData.value.newPayPrice = (payPriceNum + adjustPrice).toFixed(2) + '元'
    }
  }
)

const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(row: TradeOrderDetailRespVO) {
  resetForm()
  formData.value.id = row.id!
  // 设置数据
  formData.value.adjustPrice = Number(formatToFraction(row.adjustPrice!))
  formData.value.payPrice = floatToFixed2(row.payPrice!) + '元'
  formData.value.newPayPrice = formData.value.payPrice
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  formLoading.value = true
  try {
    // 提交请求
    const { payPrice: _payPrice, newPayPrice: _newPayPrice, ...data } = cloneDeep(unref(formData))
    data.adjustPrice = convertToInteger(data.adjustPrice)
    await updateOrderPrice(data as TradeOrderUpdatePriceReqVO)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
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

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="订单调价" width="25%">
    <el-form ref="formRef" v-loading="formLoading" :model="formData" label-width="100px">
      <el-form-item label="应付金额(总)">
        <el-input v-model="formData.payPrice" disabled />
      </el-form-item>
      <el-form-item label="订单调价">
        <el-input-number v-model="formData.adjustPrice" :precision="2" :step="0.1" class="w-100%" />
        <el-tag class="ml-10px" type="warning">订单调价。 正数，加价；负数，减价</el-tag>
      </el-form-item>
      <el-form-item label="调价后">
        <el-input v-model="formData.newPayPrice" disabled />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
