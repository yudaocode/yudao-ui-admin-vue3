<!-- 派车单改派弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsTripReassignReqVO, TmsTripRespVO } from '@/api/tms/dispatch/trip'
import type { TripCapacity } from '@/views/tms/utils'

import { getTrip, reassignTrip } from '@/api/tms/dispatch/trip'

import { CapacityFields } from '../../components'

defineOptions({ name: 'TmsTripReassignForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const trip = ref<TmsTripRespVO>()
const defaultData: Partial<TmsTripReassignReqVO> & TripCapacity = {
  outsourced: false,
  confirmWarnings: false
}
const formData = ref<Partial<TmsTripReassignReqVO> & TripCapacity>({ ...defaultData })
const formRules = reactive<FormRules>({
  carrierId: [{ required: true, message: '承运商不能为空', trigger: 'change' }],
  vehicleId: [{ required: true, message: '主车不能为空', trigger: 'change' }],
  driverId: [{ required: true, message: '司机不能为空', trigger: 'change' }],
  reason: [{ required: true, message: '改派原因不能为空', trigger: 'blur' }]
})

/** 打开表单 */
async function open(id: number) {
  resetForm()
  dialogVisible.value = true
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getTrip(id)
    if (!data) {
      message.error('派车单不存在')
      dialogVisible.value = false
      return
    }
    trip.value = data
    formData.value = {
      ...formData.value,
      outsourced: !!data.carrierId,
      carrierId: data.carrierId,
      vehicleId: data.vehicleId,
      trailerId: data.trailerId,
      driverId: data.driverId
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
  await nextTick()
  formRef.value?.clearValidate()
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
    await reassignTrip(formData.value as TmsTripReassignReqVO)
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="改派运力" width="860px">
    <ElDescriptions v-if="trip" :column="4" border class="mb-16px" title="当前运力">
      <ElDescriptionsItem label="承运商">{{ trip.carrierName || '自营' }}</ElDescriptionsItem>
      <ElDescriptionsItem label="主车">{{ trip.vehicleNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="挂车">{{ trip.trailerNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="司机">{{ trip.driverName }}</ElDescriptionsItem>
    </ElDescriptions>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElRow :gutter="20">
        <CapacityFields v-model="formData" :plan-depart-time="trip?.planDepartTime" />
        <ElCol :span="12">
          <ElFormItem label="提醒确认" prop="confirmWarnings">
            <template #label>
              <Tooltip
                message="存在未作废的应付费用时不能更换承运商；证照过期、超载不能通过确认放行"
                title="提醒确认"
              />
            </template>
            <ElCheckbox v-model="formData.confirmWarnings">忽略排班冲突等提醒</ElCheckbox>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="改派原因" prop="reason">
            <ElInput
              v-model="formData.reason"
              :rows="2"
              maxlength="255"
              placeholder="请输入改派原因"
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
