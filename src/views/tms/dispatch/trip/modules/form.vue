<!-- 编辑派车单配载：差量更新订单已派量 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsTripRespVO, TmsTripUpdateReqVO } from '@/api/tms/dispatch/trip'
import type { TmsDispatchOrderRespVO, TmsTripStopCreateReqVO } from '@/api/tms/dispatch/workbench'

import { getTrip, updateTrip } from '@/api/tms/dispatch/trip'
import { generateStops } from '@/api/tms/dispatch/workbench'
import { formatCount } from '@/utils/number'
import { formatMeasure, getMeasurePrecision, getMeasureUnit } from '@/views/tms/utils'

import { DispatchOrderSelect, StopEditor } from '../../components'
import { buildLoaded } from '../../utils'

/** 配载行 */
interface TripOrderRow {
  customerName: string // 货主名称
  loadedCount?: number // 实装件数
  loadedMeasure: number // 新实装主计量
  loadedVolume?: number // 实装体积
  loadedWeight?: number // 实装重量
  measureType: number // 主计量维度，参见 TmsMeasureTypeEnum 枚举
  orderId: number // 订单编号
  orderNo: string // 订单号
  originalMeasure: number // 原实装主计量，新增订单为 0
  remainingMeasure: number // 订单剩余可派量
  scale: (measure: number) => {
    loadedCount?: number
    loadedVolume?: number
    loadedWeight?: number
  } // 按主计量换算辅助计量
}

defineOptions({ name: 'TmsTripForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const trip = ref<TmsTripRespVO>()
const rows = ref<TripOrderRow[]>([])
const stops = ref<TmsTripStopCreateReqVO[]>([])
const addOrderId = ref<number>()
const defaultData: Partial<TmsTripUpdateReqVO> = {
  planDepartTime: undefined,
  remark: undefined,
  confirmWarnings: false
}
const formData = ref<Partial<TmsTripUpdateReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  planDepartTime: [{ required: true, message: '计划发车时间不能为空', trigger: 'change' }]
})
const orderNoMap = computed(() =>
  Object.fromEntries(rows.value.map((row) => [row.orderId, row.orderNo]))
)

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
    formData.value.planDepartTime = data.planDepartTime
    formData.value.remark = data.remark
    stops.value = (data.stops || []).map((stop) => ({ ...stop }))
    rows.value = (data.orders || []).map((order) => ({
      ...order,
      originalMeasure: order.loadedMeasure,
      scale: (measure: number) => {
        const ratio = order.loadedMeasure ? measure / order.loadedMeasure : 0
        return {
          loadedWeight: Number(((order.loadedWeight || 0) * ratio).toFixed(3)),
          loadedVolume: Number(((order.loadedVolume || 0) * ratio).toFixed(3)),
          loadedCount: Math.round((order.loadedCount || 0) * ratio)
        }
      }
    }))
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 重新生成经停站 */
async function refreshStops() {
  stops.value = await generateStops(rows.value.map((row) => row.orderId))
}

/** 添加订单，默认装完剩余量 */
async function handleAdd(order?: TmsDispatchOrderRespVO) {
  if (!order) {
    return
  }
  rows.value.push({
    orderId: order.id,
    orderNo: order.no,
    customerName: order.customerName,
    measureType: order.measureType,
    remainingMeasure: order.remainingMeasure,
    originalMeasure: 0,
    loadedMeasure: order.remainingMeasure,
    ...buildLoaded(order, order.remainingMeasure),
    scale: (measure: number) => buildLoaded(order, measure)
  })
  addOrderId.value = undefined
  await refreshStops()
}

/** 移除订单，至少保留一单 */
async function handleRemove(index: number) {
  rows.value.splice(index, 1)
  await refreshStops()
}

/** 主计量变化时，换算辅助计量 */
function handleMeasureChange(row: TripOrderRow) {
  Object.assign(row, row.scale(row.loadedMeasure || 0))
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
    await updateTrip({
      ...formData.value,
      orders: rows.value,
      stops: stops.value
    } as TmsTripUpdateReqVO)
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
  rows.value = []
  stops.value = []
  addOrderId.value = undefined
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`编辑配载 ${trip?.no || ''}`" width="1080px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="计划发车" prop="planDepartTime">
            <ElDatePicker
              v-model="formData.planDepartTime"
              class="!w-1/1"
              placeholder="请选择计划发车"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="添加订单">
            <DispatchOrderSelect
              v-model="addOrderId"
              :exclude-ids="rows.map((row) => row.orderId)"
              @change="handleAdd"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24" class="mb-16px">
          <ElTable :data="rows" border row-key="orderId">
            <ElTableColumn align="center" label="订单号" prop="orderNo" min-width="170" />
            <ElTableColumn align="center" label="货主" prop="customerName" min-width="140" />
            <ElTableColumn align="right" label="订单剩余" width="120">
              <template #default="{ row }">
                {{ formatMeasure(row.remainingMeasure, row.measureType) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="原实装" width="110">
              <template #default="{ row }">
                {{ formatMeasure(row.originalMeasure, row.measureType) }}
              </template>
            </ElTableColumn>
            <ElTableColumn label="新实装" width="140">
              <template #default="{ row }">
                <div class="flex items-center gap-4px">
                  <ElInputNumber
                    v-model="row.loadedMeasure"
                    :controls="false"
                    :max="row.originalMeasure + row.remainingMeasure"
                    :min="0"
                    :precision="getMeasurePrecision(row.measureType)"
                    class="!w-85px"
                    @change="handleMeasureChange(row)"
                  />
                  {{ getMeasureUnit(row.measureType) }}
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="差量" width="100">
              <template #default="{ row }">
                {{ formatCount((row.loadedMeasure || 0) - row.originalMeasure) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="吨 / 方 / 件" width="170">
              <template #default="{ row }">
                {{ formatCount(row.loadedWeight) }} / {{ formatCount(row.loadedVolume) }} /
                {{ row.loadedCount || 0 }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" fixed="right" label="操作" width="70">
              <template #default="{ $index }">
                <ElButton
                  :disabled="rows.length === 1"
                  link
                  type="danger"
                  @click="handleRemove($index)"
                >
                  移除
                </ElButton>
              </template>
            </ElTableColumn>
          </ElTable>
        </ElCol>
        <ElCol :span="24" class="mb-16px">
          <StopEditor v-model="stops" :order-no-map="orderNoMap" />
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
        <ElCol :span="24">
          <ElFormItem label="提醒确认" prop="confirmWarnings">
            <ElCheckbox v-model="formData.confirmWarnings">忽略排班冲突等提醒</ElCheckbox>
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
