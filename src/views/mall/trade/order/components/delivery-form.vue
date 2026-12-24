<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { DeliveryExpressSimpleRespVO } from '@/api/mall/trade/delivery/express'
import type { TradeOrderDeliveryReqVO, TradeOrderDetailRespVO } from '@/api/mall/trade/order'

import { getSimpleDeliveryExpressList } from '@/api/mall/trade/delivery/express'
import { deliveryOrder } from '@/api/mall/trade/order'
import { assignExistingKeys } from '@/utils'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'OrderDeliveryForm' })
const emit = defineEmits<{ success: [value: boolean] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const expressType = ref('express') // 如果值是 express，则是快递；none 则是无；未来做同城配送；
const formData = ref<Partial<TradeOrderDeliveryReqVO>>({
  id: undefined, // 订单编号
  logisticsId: undefined, // 物流公司编号
  logisticsNo: '' // 物流编号
})
const formRules = reactive<FormRules<TradeOrderDeliveryReqVO>>({
  logisticsId: [{ required: true, message: '发货物流公司不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const deliveryExpressList = ref<DeliveryExpressSimpleRespVO[]>([])
const deliveryExpressOptions = computed(() => buildStatusOptions(deliveryExpressList.value))

/** 打开表单 */
async function open(row: TradeOrderDetailRespVO) {
  resetForm()
  // 设置数据
  assignExistingKeys(formData.value, row)
  if (row.logisticsId === 0) {
    expressType.value = 'none'
  }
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
    const data = unref(formData)
    if (expressType.value === 'none') {
      // 无需发货的情况
      data.logisticsId = 0
      data.logisticsNo = ''
    }
    await deliveryOrder(data as TradeOrderDeliveryReqVO)
    message.success('操作成功')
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
    logisticsId: undefined, // 物流公司编号
    logisticsNo: '' // 物流编号
  }
  formRef.value?.resetFields()
}

/** 初始化 */
onMounted(async () => {
  deliveryExpressList.value = await getSimpleDeliveryExpressList()
})

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="订单发货" width="25%">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="发货方式">
        <ElRadioGroup v-model="expressType">
          <ElRadio border value="express">快递物流</ElRadio>
          <ElRadio border value="none">无需发货</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <template v-if="expressType === 'express'">
        <ElFormItem label="物流公司" prop="logisticsId">
          <ElSelect v-model="formData.logisticsId" placeholder="请选择" style="width: 100%">
            <ElOption
              v-for="item in deliveryExpressOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id!"
              :disabled="item.disabled"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="物流单号">
          <ElInput v-model="formData.logisticsNo" />
        </ElFormItem>
      </template>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
