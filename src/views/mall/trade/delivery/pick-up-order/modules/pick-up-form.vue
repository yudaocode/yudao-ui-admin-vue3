<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TradeOrderDetailRespVO } from '@/api/mall/trade/order'

import { getOrderByPickUpVerifyCode, pickUpOrderByVerifyCode } from '@/api/mall/trade/order'
import { DeliveryTypeEnum, TradeOrderStatusEnum } from '@/utils/constants'
import TradeOrderDetail from '@/views/mall/trade/order/detail/index.vue'

/** 订单核销表单 */
defineOptions({ name: 'OrderPickUpForm' })
const emit = defineEmits<{ success: [value: boolean] }>()

const message = useMessage()

const dialogVisible = ref(false)
const detailDialogVisible = ref(false)
const formLoading = ref(false)
const formRules = reactive({
  pickUpVerifyCode: [{ required: true, message: '核销码不能为空', trigger: 'blur' }]
})
const formData = ref({
  pickUpVerifyCode: '' // 核销码
})
const formRef = ref<FormInstance>()
const orderDetails = ref<Partial<TradeOrderDetailRespVO>>({})

/** 打开弹窗：传入核销码时直接查询订单，否则显示核销码输入框 */
async function open(pickUpVerifyCode?: string) {
  resetForm()
  if (pickUpVerifyCode != null) {
    formData.value.pickUpVerifyCode = pickUpVerifyCode
    await loadOrderByPickUpVerifyCode()
  } else {
    dialogVisible.value = true
  }
}

/** 提交核销 */
async function submitForm() {
  formLoading.value = true
  try {
    // 提交请求
    await pickUpOrderByVerifyCode(formData.value.pickUpVerifyCode)
    message.success('核销成功')
    detailDialogVisible.value = false
    dialogVisible.value = false
    emit('success', true)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    pickUpVerifyCode: '' // 核销码
  }
  formRef.value?.resetFields()
}

/** 校验核销码后查询订单 */
async function getOrderByPickUpVerifyCodeClick() {
  // 校验表单
  if (!formRef) {
    return
  }
  const valid = await formRef.value!.validate()
  if (!valid) {
    return
  }
  await loadOrderByPickUpVerifyCode()
}

/** 查询核销码对应的订单 */
async function loadOrderByPickUpVerifyCode() {
  formLoading.value = true
  try {
    const data = await getOrderByPickUpVerifyCode(formData.value.pickUpVerifyCode)
    if (data?.deliveryType !== DeliveryTypeEnum.PICK_UP.type) {
      message.error('未查询到订单')
      return
    }
    if (data?.status !== TradeOrderStatusEnum.UNDELIVERED.status) {
      message.error('订单不是待核销状态')
      return
    }
    orderDetails.value = data
    // 显示详情对话框
    detailDialogVisible.value = true
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <!-- 核销对话框 -->
  <Dialog v-model="dialogVisible" title="订单核销" width="35%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item prop="pickUpVerifyCode" label="核销码">
        <el-input v-model="formData.pickUpVerifyCode" placeholder="请输入核销码" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" :disabled="formLoading" @click="getOrderByPickUpVerifyCodeClick">
        查询
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <!-- 核销确认对话框 -->
  <Dialog v-model="detailDialogVisible" title="订单详情" width="55%">
    <TradeOrderDetail v-if="orderDetails.id" :id="orderDetails.id" :show-pick-up="false" />
    <template #footer>
      <el-button type="primary" :disabled="formLoading" @click="submitForm"> 确认核销 </el-button>
      <el-button @click="detailDialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
