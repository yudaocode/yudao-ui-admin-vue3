<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { DeliveryExpressSimpleRespVO } from '@/api/mall/trade/delivery/express'
import type { TradeOrderDeliveryReqVO, TradeOrderDetailRespVO } from '@/api/mall/trade/order'

import { getSimpleDeliveryExpressList } from '@/api/mall/trade/delivery/express'
import { deliveryOrder } from '@/api/mall/trade/order'
import { assignExistingKeys } from '@/utils'

defineOptions({ name: 'OrderDeliveryForm' })
const emit = defineEmits<{ success: [value: boolean] }>()

const { t } = useI18n()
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
    if (expressType.value === 'none') {
      // 无需发货的情况
      data.logisticsId = 0
      data.logisticsNo = ''
    }
    await deliveryOrder(data as TradeOrderDeliveryReqVO)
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
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="发货方式">
        <el-radio-group v-model="expressType">
          <el-radio border value="express">快递物流</el-radio>
          <el-radio border value="none">无需发货</el-radio>
        </el-radio-group>
      </el-form-item>
      <template v-if="expressType === 'express'">
        <el-form-item label="物流公司" prop="logisticsId">
          <el-select v-model="formData.logisticsId" placeholder="请选择" style="width: 100%">
            <el-option
              v-for="item in deliveryExpressList"
              :key="item.id"
              :label="item.name"
              :value="item.id!"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="物流单号">
          <el-input v-model="formData.logisticsNo" />
        </el-form-item>
      </template>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
