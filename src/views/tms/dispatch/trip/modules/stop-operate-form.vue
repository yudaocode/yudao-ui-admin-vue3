<!-- 经停站到达、装卸完成登记弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  TmsTripOrderRespVO,
  TmsTripRespVO,
  TmsTripStopArriveReqVO,
  TmsTripStopFinishReqVO,
  TmsTripStopRespVO
} from '@/api/tms/dispatch/trip'

import { arriveTripStop, finishTripStop } from '@/api/tms/dispatch/trip'
import { cloneDeep } from '@/utils'
import { TmsTripStopStatusEnum, TmsTripStopTypeEnum } from '@/utils/constants'
import { formatCount } from '@/utils/number'
import { formatMeasure, getMeasurePrecision, getMeasureUnit } from '@/views/tms/utils'

/** 本站订单的装卸量 */
interface StopOrderRow {
  measure: number // 实装或实卸主计量
  order: TmsTripOrderRespVO // 配载订单
}

defineOptions({ name: 'TmsTripStopOperateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => {
  if (isArrive.value) {
    return '到站登记'
  }
  return isLoad.value ? '装货完成登记' : '卸货完成登记'
})
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const stop = ref<TmsTripStopRespVO>()
const skipping = ref(false) // 前面是否还有未完成的站点
const orderRows = ref<StopOrderRow[]>([])
const defaultData: Partial<TmsTripStopArriveReqVO & TmsTripStopFinishReqVO> = {
  remark: undefined,
  voucherUrls: []
}
const formData = ref<Partial<TmsTripStopArriveReqVO & TmsTripStopFinishReqVO>>(
  cloneDeep(defaultData)
)
const formRules = reactive<FormRules>({
  remark: [{ required: true, message: '代司机操作需要填写备注', trigger: 'blur' }]
})
const isArrive = computed(() => stop.value?.status === TmsTripStopStatusEnum.PENDING)
const isLoad = computed(() => stop.value?.type === TmsTripStopTypeEnum.LOAD)
const timeField = computed(() => (isArrive.value ? 'arriveTime' : 'finishTime')) // 登记时间对应的表单字段

/** 打开表单：待到达时登记到站，已到达时登记装卸完成 */
function open(trip: TmsTripRespVO, item: TmsTripStopRespVO) {
  resetForm()
  dialogVisible.value = true
  stop.value = item
  formData.value.stopId = item.id
  skipping.value = (trip.stops || []).some(
    (other) => other.sort < item.sort && other.status !== TmsTripStopStatusEnum.FINISHED
  )
  orderRows.value = (trip.orders || [])
    .filter((order) => item.orderIds.includes(order.orderId))
    .map((order) => ({ order, measure: order.loadedMeasure }))
}

/** 确认跳站，前面没有未完成站点时直接通过 */
async function confirmSkip() {
  if (!isArrive.value || !skipping.value) {
    return true
  }
  try {
    await message.confirm('前面还有未完成的站点，确认跳过并登记本站到达吗？')
  } catch {
    return false
  }
  return true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid || !(await confirmSkip())) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (isArrive.value) {
      await arriveTripStop({
        ...formData.value,
        confirmSkip: skipping.value
      } as TmsTripStopArriveReqVO)
    } else {
      await finishTripStop({
        ...formData.value,
        orders: orderRows.value.map((row) => ({ orderId: row.order.orderId, measure: row.measure }))
      } as TmsTripStopFinishReqVO)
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
  stop.value = undefined
  skipping.value = false
  orderRows.value = []
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" append-to-body width="720px">
    <ElAlert
      v-if="stop"
      :closable="false"
      :title="`正在代司机登记：第 ${stop.sort} 站 ${stop.areaName || ''} ${stop.address}`"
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
        <ElCol v-if="!isArrive" :span="24" class="mb-16px">
          <ElTable :data="orderRows" border>
            <ElTableColumn align="center" label="订单号" prop="order.orderNo" min-width="170" />
            <ElTableColumn align="center" label="货主" prop="order.customerName" min-width="140" />
            <ElTableColumn align="right" label="本车实装" width="130">
              <template #default="{ row }">
                {{ formatMeasure(row.order.loadedMeasure, row.order.measureType) }}
              </template>
            </ElTableColumn>
            <ElTableColumn :label="isLoad ? '实际装货' : '实际卸货'" width="150">
              <template #default="{ row }">
                <div class="flex items-center gap-4px">
                  <ElInputNumber
                    v-model="row.measure"
                    :controls="false"
                    :min="0"
                    :precision="getMeasurePrecision(row.order.measureType)"
                    class="!w-90px"
                  />
                  {{ getMeasureUnit(row.order.measureType) }}
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="差异" width="100">
              <template #default="{ row }">
                {{ formatCount((row.measure || 0) - row.order.loadedMeasure) }}
              </template>
            </ElTableColumn>
          </ElTable>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem :label="isArrive ? '到达时间' : '完成时间'" :prop="timeField">
            <ElDatePicker
              v-model="formData[timeField]"
              class="!w-1/1"
              placeholder="不填写时使用当前时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="!isArrive" :span="24">
          <ElFormItem label="现场凭证" prop="voucherUrls">
            <ImageUpload v-model="formData.voucherUrls" :max-number="9" directory="tms" multiple />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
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
