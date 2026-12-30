<!-- 修正派车单实装量弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsTripOrderRespVO, TmsTripUpdateLoadedReqVO } from '@/api/tms/dispatch/trip'

import { getTrip, updateTripLoaded } from '@/api/tms/dispatch/trip'
import { formatMeasure, getMeasurePrecision, getMeasureUnit } from '@/views/tms/utils'

defineOptions({ name: 'TmsTripLoadedForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const orders = ref<TmsTripOrderRespVO[]>([])
const measures = ref<Record<number, number>>({}) // 新实装量，key 为订单编号
const defaultData: Partial<TmsTripUpdateLoadedReqVO> = { reason: undefined }
const formData = ref<Partial<TmsTripUpdateLoadedReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  reason: [{ required: true, message: '修正原因不能为空', trigger: 'blur' }]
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
    orders.value = data.orders || []
    measures.value = Object.fromEntries(
      orders.value.map((order) => [order.orderId, order.loadedMeasure])
    )
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 按主计量的比例换算辅助计量 */
function scale(order: TmsTripOrderRespVO, value?: number) {
  if (value === undefined || value === null || !order.loadedMeasure) {
    return value
  }
  return Number(((value * measures.value[order.orderId]) / order.loadedMeasure).toFixed(3))
}

/** 筛选实装量有变化的订单，并换算辅助计量 */
function buildChangedOrders() {
  return orders.value
    .filter((order) => measures.value[order.orderId] !== order.loadedMeasure)
    .map((order) => ({
      orderId: order.orderId,
      loadedMeasure: measures.value[order.orderId],
      loadedWeight: scale(order, order.loadedWeight),
      loadedVolume: scale(order, order.loadedVolume),
      loadedCount: Math.round(scale(order, order.loadedCount) || 0)
    }))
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
    await updateTripLoaded({
      ...formData.value,
      orders: buildChangedOrders()
    } as TmsTripUpdateLoadedReqVO)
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
  orders.value = []
  measures.value = {}
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="修正实装量" width="760px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24" class="mb-16px">
          <ElTable :data="orders" border>
            <ElTableColumn align="center" label="订单号" prop="orderNo" min-width="170" />
            <ElTableColumn align="center" label="货主" prop="customerName" min-width="140" />
            <ElTableColumn align="right" label="订单剩余" width="120">
              <template #default="{ row }">
                {{ formatMeasure(row.remainingMeasure, row.measureType) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="原实装" width="120">
              <template #default="{ row }">
                {{ formatMeasure(row.loadedMeasure, row.measureType) }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="新实装" width="150">
              <template #default="{ row }">
                <div class="flex items-center gap-4px">
                  <ElInputNumber
                    v-model="measures[row.orderId]"
                    :controls="false"
                    :max="row.loadedMeasure + row.remainingMeasure"
                    :min="0"
                    :precision="getMeasurePrecision(row.measureType)"
                    class="!w-90px"
                  />
                  {{ getMeasureUnit(row.measureType) }}
                </div>
              </template>
            </ElTableColumn>
          </ElTable>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="修正原因" prop="reason">
            <template #label>
              <Tooltip
                message="只能修正已装货且回单未核收的订单；修正后同步更新订单已派量，并重新分摊成本"
                title="修正原因"
              />
            </template>
            <ElInput
              v-model="formData.reason"
              :rows="2"
              maxlength="255"
              placeholder="请输入修正原因"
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
