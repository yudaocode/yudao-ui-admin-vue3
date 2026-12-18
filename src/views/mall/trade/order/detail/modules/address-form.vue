<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TradeOrderDetailRespVO, TradeOrderUpdateAddressReqVO } from '@/api/mall/trade/order'

import { updateOrderAddress } from '@/api/mall/trade/order'
import { assignExistingKeys } from '@/utils'
import { AreaCascader } from '@/views/system/area/components'

defineOptions({ name: 'OrderUpdateAddressForm' })
const emit = defineEmits<{ success: [value: boolean] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<TradeOrderUpdateAddressReqVO>>({
  id: undefined, // 订单编号
  receiverName: '', // 收件人名称
  receiverMobile: '', // 收件人手机
  receiverAreaId: undefined, //收件人地区编号
  receiverDetailAddress: '' //收件人详细地址
})
const formRules = reactive<FormRules<TradeOrderUpdateAddressReqVO>>({
  receiverName: [{ required: true, message: '收件人名称不能为空', trigger: 'blur' }],
  receiverMobile: [{ required: true, message: '收件人手机不能为空', trigger: 'blur' }],
  receiverAreaId: [{ required: true, message: '收件人地区不能为空', trigger: 'change' }],
  receiverDetailAddress: [{ required: true, message: '收件人详细地址不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(row: TradeOrderDetailRespVO) {
  resetForm()
  // 设置数据
  assignExistingKeys(formData.value, row)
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
    await updateOrderAddress(data as TradeOrderUpdateAddressReqVO)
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
    receiverName: '', // 收件人名称
    receiverMobile: '', // 收件人手机
    receiverAreaId: undefined, //收件人地区编号
    receiverDetailAddress: '' //收件人详细地址
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="修改订单收货地址" width="35%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-form-item label="收件人" prop="receiverName">
        <el-input v-model="formData.receiverName" placeholder="请输入收件人名称" />
      </el-form-item>
      <el-form-item label="手机号" prop="receiverMobile">
        <el-input v-model="formData.receiverMobile" placeholder="请输入收件人手机号" />
      </el-form-item>
      <el-form-item label="所在地" prop="receiverAreaId">
        <AreaCascader
          v-model="formData.receiverAreaId"
          class="!w-1/1"
          placeholder="请选择收件人所在地"
        />
      </el-form-item>
      <el-form-item label="详细地址" prop="receiverDetailAddress">
        <el-input
          v-model="formData.receiverDetailAddress"
          :rows="3"
          placeholder="请输入收件人详细地址"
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
