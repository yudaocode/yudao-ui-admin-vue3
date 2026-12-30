<!-- 签收登记弹窗：生成回单，不直接产生费用 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsTrackEventSignReqVO } from '@/api/tms/transit/track'
import type { TmsTripRespVO } from '@/api/tms/dispatch/trip'

import { getTransitTrip } from '@/api/tms/dispatch/trip'
import { signOrder } from '@/api/tms/transit/track'
import { cloneDeep } from '@/utils'
import { formatMeasure, getMeasureUnit } from '@/views/tms/utils'

defineOptions({ name: 'TmsTrackSignForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const trip = ref<TmsTripRespVO>()
const defaultData: Partial<TmsTrackEventSignReqVO> = { fileUrls: [], poundFileUrls: [] }
const formData = ref<Partial<TmsTrackEventSignReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  orderId: [{ required: true, message: '订单不能为空', trigger: 'change' }],
  signTime: [{ required: true, message: '签收时间不能为空', trigger: 'change' }],
  signerName: [{ required: true, message: '签收人不能为空', trigger: 'blur' }],
  remark: [{ required: true, message: '调度代操作需要填写备注', trigger: 'blur' }]
})
const order = computed(() =>
  trip.value?.orders?.find((item) => item.orderId === formData.value.orderId)
)
const signableOrders = computed(() =>
  (trip.value?.orders || []).filter(
    (item) => item.receiptStatus === undefined || item.receiptStatus === null
  )
) // 已有回单的订单不能重复签收

/** 打开表单 */
async function open(tripId: number) {
  resetForm()
  dialogVisible.value = true
  formData.value.tripId = tripId
  formData.value.signTime = Date.now()
  formLoading.value = true
  try {
    const data = await getTransitTrip(tripId)
    if (!data) {
      message.error('派车单不存在')
      dialogVisible.value = false
      return
    }
    trip.value = data
    if (signableOrders.value.length === 1) {
      formData.value.orderId = signableOrders.value[0].orderId
      handleOrderChange()
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 选择订单时，带出实卸量和装货净重 */
function handleOrderChange() {
  formData.value.unloadedMeasure = order.value?.loadedMeasure
  formData.value.loadWeight = order.value?.loadedWeight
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
    await signOrder(formData.value as TmsTrackEventSignReqVO)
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
  <Dialog v-model="dialogVisible" title="签收登记" width="800px">
    <ElAlert
      :closable="false"
      class="!mb-16px"
      show-icon
      title="签收后生成回单；有回单照片进入待核收，否则待上传。月结、回单付的费用需财务核收回单后才能入账。"
      type="info"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="订单" prop="orderId">
            <ElSelect
              v-model="formData.orderId"
              class="w-1/1"
              no-data-text="该车次的订单都已签收"
              placeholder="请选择订单"
              @change="handleOrderChange"
            >
              <ElOption
                v-for="item in signableOrders"
                :key="item.orderId"
                :label="`${item.orderNo}（${item.customerName}，本车 ${formatMeasure(item.loadedMeasure, item.measureType)}）`"
                :value="item.orderId"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="签收时间" prop="signTime">
            <ElDatePicker
              v-model="formData.signTime"
              class="!w-1/1"
              placeholder="请选择签收时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="签收人" prop="signerName">
            <ElInput v-model="formData.signerName" maxlength="64" placeholder="请输入签收人" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem
            :label="order ? `实卸量(${getMeasureUnit(order.measureType)})` : '实卸量'"
            prop="unloadedMeasure"
          >
            <ElInputNumber
              v-model="formData.unloadedMeasure"
              :controls="false"
              :min="0"
              :precision="3"
              class="!w-1/1"
              placeholder="默认本车实装量"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="装货净重(吨)" prop="loadWeight">
            <ElInputNumber
              v-model="formData.loadWeight"
              :controls="false"
              :min="0"
              :precision="3"
              class="!w-1/1"
              placeholder="大宗必填，可后补"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="实收净重(吨)" prop="receiveWeight">
            <ElInputNumber
              v-model="formData.receiveWeight"
              :controls="false"
              :min="0"
              :precision="3"
              class="!w-1/1"
              placeholder="大宗必填，可后补"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="回单照片" prop="fileUrls">
            <ImageUpload v-model="formData.fileUrls" :max-number="9" directory="tms" multiple />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="磅单照片" prop="poundFileUrls">
            <ImageUpload
              v-model="formData.poundFileUrls"
              :max-number="9"
              directory="tms"
              multiple
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              :rows="2"
              maxlength="255"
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
