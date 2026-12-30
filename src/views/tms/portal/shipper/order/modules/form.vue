<!-- 货主自助下单弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  ShipperPortalAddressRespVO,
  ShipperPortalOrderSaveReqVO
} from '@/api/tms/portal/shipper/order'

import {
  createOrder,
  getAddressSimpleList,
  getOrder,
  updateOrder
} from '@/api/tms/portal/shipper/order'
import { useValidator } from '@/hooks/web/useValidator'
import { cloneDeep } from '@/utils'
import {
  ADDRESS_TYPE_LOAD,
  ADDRESS_TYPE_UNLOAD,
  DICT_TYPE,
  TmsTransportModeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { fenToYuan, yuanToFen } from '@/utils/number'
import { OrderAddressFields, OrderItemForm } from '@/views/tms/order/order/components'

defineOptions({ name: 'TmsShipperPortalOrderForm' })

const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { phone } = useValidator()

const dialogVisible = ref(false)
const title = computed(() => (formData.value.id ? '编辑托运订单' : '自助下单'))
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const addresses = ref<ShipperPortalAddressRespVO[]>([])
const defaultData: ShipperPortalOrderSaveReqVO = {
  transportMode: TmsTransportModeEnum.FTL,
  goods: [{ goodsName: '', count: 1, weight: 0, volume: 0 }]
}
const formData = ref<ShipperPortalOrderSaveReqVO>(cloneDeep(defaultData)) // 声明货值以元为单位
const formRules = computed<FormRules>(() => ({
  ...getAddressRules('sender', !!formData.value.senderAddressId, '发货'),
  ...getAddressRules('receiver', !!formData.value.receiverAddressId, '收货')
}))
const senderAddresses = computed(() =>
  addresses.value.filter((item) => item.addressType !== ADDRESS_TYPE_UNLOAD)
)
const receiverAddresses = computed(() =>
  addresses.value.filter((item) => item.addressType !== ADDRESS_TYPE_LOAD)
)

/** 获得地址的校验规则，已选常用地址时不需要手填 */
function getAddressRules(prefix: 'receiver' | 'sender', selected: boolean, label: string) {
  if (selected) {
    return {}
  }
  return {
    [`${prefix}Name`]: [{ required: true, message: `${label}单位不能为空`, trigger: 'blur' }],
    [`${prefix}Mobile`]: [
      { required: true, message: `${label}联系电话不能为空`, trigger: 'blur' },
      { ...phone('请输入正确的手机号码'), trigger: 'blur' }
    ],
    [`${prefix}AreaId`]: [{ required: true, message: `${label}地区不能为空`, trigger: 'change' }],
    [`${prefix}Address`]: [{ required: true, message: `${label}地址不能为空`, trigger: 'blur' }]
  }
}

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  formData.value.id = id
  formLoading.value = true
  try {
    addresses.value = await getAddressSimpleList()
    if (id) {
      const data = await getOrder(id)
      if (!data) {
        message.error('订单不存在')
        dialogVisible.value = false
        return
      }
      formData.value = {
        ...data,
        declaredValue: data.declaredValue == null ? undefined : fenToYuan(data.declaredValue)
      }
    }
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
    const { id, declaredValue } = formData.value
    const data = {
      ...formData.value,
      declaredValue: declaredValue == null ? undefined : yuanToFen(declaredValue)
    }
    if (id) {
      await updateOrder(data)
    } else {
      await createOrder(data)
    }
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
  addresses.value = []
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="980px">
    <ElAlert
      :closable="false"
      class="!mb-16px"
      show-icon
      title="提交后为待受理，受理前可以修改或取消；受理后需要变更请联系客服"
      type="info"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="110px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="委托单号" prop="customerOrderNo">
            <ElInput
              v-model="formData.customerOrderNo"
              maxlength="64"
              placeholder="请输入委托单号"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="业务模式" prop="transportMode">
            <ElSelect v-model="formData.transportMode" class="w-1/1" placeholder="请选择业务模式">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_TRANSPORT_MODE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="货物类型" prop="goodsType">
            <ElSelect
              v-model="formData.goodsType"
              clearable
              class="w-1/1"
              placeholder="请选择货物类型"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_GOODS_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElDivider content-position="left">发货信息</ElDivider>
      <OrderAddressFields
        v-model="formData"
        v-model:address-id="formData.senderAddressId"
        :addresses="senderAddresses"
        label="发货"
        prefix="sender"
      />
      <ElDivider content-position="left">收货信息</ElDivider>
      <OrderAddressFields
        v-model="formData"
        v-model:address-id="formData.receiverAddressId"
        :addresses="receiverAddresses"
        label="收货"
        prefix="receiver"
      />
      <ElDivider content-position="left">货物与时间</ElDivider>
      <OrderItemForm v-model="formData.goods" class="mb-16px" prop="goods" simple />
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="要求提货时间" prop="requirePickupTime">
            <ElDatePicker
              v-model="formData.requirePickupTime"
              class="!w-1/1"
              placeholder="请选择要求提货时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="要求送达时间" prop="requireDeliveryTime">
            <ElDatePicker
              v-model="formData.requireDeliveryTime"
              class="!w-1/1"
              placeholder="请选择要求送达时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="声明货值(元)" prop="declaredValue">
            <ElInputNumber
              v-model="formData.declaredValue"
              :controls="false"
              :min="0"
              :precision="2"
              class="!w-1/1"
              placeholder="选填，用于理赔参考"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="customerRemark">
            <ElInput
              v-model="formData.customerRemark"
              :rows="2"
              maxlength="500"
              placeholder="请输入备注"
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
