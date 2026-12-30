<!-- 异常上报弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsTripRespVO } from '@/api/tms/dispatch/trip'
import type { TmsExceptionCreateReqVO } from '@/api/tms/transit/exception'

import { getTransitTrip } from '@/api/tms/dispatch/trip'
import { createException } from '@/api/tms/transit/exception'
import { cloneDeep } from '@/utils'
import { DICT_TYPE, TmsExceptionTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { TripExceptionSelect } from '@/views/tms/dispatch/trip/components'
import { OrderExceptionSelect } from '@/views/tms/order/order/components'

defineOptions({ name: 'TmsExceptionReportForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const trip = ref<TmsTripRespVO>() // 已选派车单
const defaultData: Partial<TmsExceptionCreateReqVO> = { type: undefined, fileUrls: [] }
const formData = ref<Partial<TmsExceptionCreateReqVO>>(cloneDeep(defaultData))
const tripOrders = computed(() => {
  if (!formData.value.tripId) {
    return undefined
  }
  return (trip.value?.orders || []).map((order) => ({
    id: order.orderId,
    no: order.orderNo,
    customerName: order.customerName
  }))
}) // 已选派车单时，只能选择该车次的订单
const fileRequired = computed(
  () =>
    formData.value.type === TmsExceptionTypeEnum.DAMAGE ||
    formData.value.type === TmsExceptionTypeEnum.SHORTAGE
)
const formRules = computed<FormRules>(() => ({
  type: [{ required: true, message: '异常类型不能为空', trigger: 'change' }],
  occurTime: [{ required: true, message: '发生时间不能为空', trigger: 'change' }],
  tripId: [
    {
      validator: (_rule, _value, callback) => {
        // 派车单、订单至少填一个
        if (!formData.value.tripId && !formData.value.orderId) {
          callback(new Error('派车单、订单至少选择一个'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ],
  description: [{ required: true, message: '异常描述不能为空', trigger: 'blur' }],
  fileUrls: [{ required: fileRequired.value, message: '货损、短少需要上传照片', trigger: 'change' }]
}))

/** 加载派车单和本车订单，只有一单时直接选中 */
async function loadTrip(tripId: number) {
  const data = await getTransitTrip(tripId)
  if (!data) {
    message.error('派车单不存在')
    dialogVisible.value = false
    return
  }
  trip.value = data
  if (tripOrders.value?.length === 1) {
    formData.value.orderId = tripOrders.value[0].id
  }
}

/** 切换派车单 */
async function handleTripChange(tripId?: number) {
  trip.value = undefined
  formData.value.orderId = undefined
  if (tripId) {
    await loadTrip(tripId)
  }
}

/** 打开表单 */
async function open(target: { orderId?: number; tripId?: number } = {}) {
  resetForm()
  dialogVisible.value = true
  formData.value.tripId = target.tripId
  formData.value.orderId = target.orderId
  formData.value.occurTime = Date.now()
  if (!target.tripId) {
    return
  }
  formLoading.value = true
  try {
    await loadTrip(target.tripId)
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
    await createException(formData.value as TmsExceptionCreateReqVO)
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
  trip.value = undefined
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="上报异常" width="760px">
    <ElAlert
      :closable="false"
      class="!mb-16px"
      show-icon
      title="只登记事实，金额和责任由审核定责时确定；上报时按当前车次锁定责任方，后续改派不影响"
      type="info"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="90px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="异常类型" prop="type">
            <ElSelect v-model="formData.type" class="w-1/1" placeholder="请选择异常类型">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_EXCEPTION_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="发生时间" prop="occurTime">
            <ElDatePicker
              v-model="formData.occurTime"
              class="!w-1/1"
              placeholder="请选择发生时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="派车单" prop="tripId">
            <TripExceptionSelect
              v-model="formData.tripId"
              :trip="trip"
              @change="handleTripChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="运输订单" prop="orderId">
            <OrderExceptionSelect
              v-model="formData.orderId"
              :options="tripOrders"
              placeholder="能定位到订单时请选择，避免扣款分摊到同车其它订单"
              @change="formRef?.validateField('tripId', () => undefined)"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="异常描述" prop="description">
            <ElInput
              v-model="formData.description"
              :rows="2"
              maxlength="500"
              placeholder="请输入异常描述"
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="现场照片" prop="fileUrls">
            <ImageUpload v-model="formData.fileUrls" :max-number="9" directory="tms" multiple />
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
