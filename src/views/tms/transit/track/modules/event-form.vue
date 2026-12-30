<!-- 途经节点上报弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsTrackEventCreateReqVO, TmsTrackTripRespVO } from '@/api/tms/transit/track'
import type { TmsTripOrderRespVO } from '@/api/tms/dispatch/trip'

import { getTransitTrip } from '@/api/tms/dispatch/trip'
import { createTrackEvent } from '@/api/tms/transit/track'
import { cloneDeep } from '@/utils'
import { TmsTrackEventTypeEnum } from '@/utils/constants'

defineOptions({ name: 'TmsTrackEventForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const trip = ref<TmsTrackTripRespVO>()
const orders = ref<TmsTripOrderRespVO[]>([])
const defaultData: Partial<TmsTrackEventCreateReqVO> = {
  eventType: TmsTrackEventTypeEnum.PASS,
  fileUrls: []
}
const formData = ref<Partial<TmsTrackEventCreateReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  eventTime: [{ required: true, message: '节点时间不能为空', trigger: 'change' }],
  remark: [{ required: true, message: '调度代操作需要填写备注', trigger: 'blur' }]
})

/** 打开表单 */
async function open(row: TmsTrackTripRespVO) {
  resetForm()
  dialogVisible.value = true
  trip.value = row
  formData.value.tripId = row.id
  formData.value.eventTime = Date.now()
  formLoading.value = true
  try {
    const data = await getTransitTrip(row.id)
    if (!data) {
      message.error('派车单不存在')
      dialogVisible.value = false
      return
    }
    orders.value = data.orders || []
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
    await createTrackEvent(formData.value as TmsTrackEventCreateReqVO)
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
  orders.value = []
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="上报途经节点" width="720px">
    <ElAlert
      v-if="trip"
      :closable="false"
      :title="`${trip.no} · ${trip.vehicleNo} · ${trip.driverName}：以调度代操作身份登记，节点只追加、不能修改`"
      class="!mb-16px"
      show-icon
      type="warning"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="节点时间" prop="eventTime">
            <ElDatePicker
              v-model="formData.eventTime"
              class="!w-1/1"
              placeholder="请选择节点时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="关联订单" prop="orderId">
            <ElSelect
              v-model="formData.orderId"
              class="w-1/1"
              clearable
              placeholder="不选时对全部订单可见"
            >
              <ElOption
                v-for="order in orders"
                :key="order.orderId"
                :label="`${order.orderNo}（${order.customerName}）`"
                :value="order.orderId"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="位置描述" prop="address">
            <ElInput
              v-model="formData.address"
              maxlength="255"
              placeholder="例如：昆山花桥服务区"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="现场照片" prop="fileUrls">
            <ImageUpload v-model="formData.fileUrls" :max-number="9" directory="tms" multiple />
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
