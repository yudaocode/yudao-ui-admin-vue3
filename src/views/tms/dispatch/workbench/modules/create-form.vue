<!-- 新建派车单向导：选运力、排经停站、校验确认 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  TmsDispatchCheckRespVO,
  TmsTripCreateReqVO,
  TmsTripStopCreateReqVO
} from '@/api/tms/dispatch/workbench'
import type { TripCapacity } from '../../components'
import type { DispatchBasketItem } from '../types'

import { createTrip } from '@/api/tms/dispatch/trip'
import { calculateTripPrice, checkTrip, generateStops } from '@/api/tms/dispatch/workbench'
import { formatCount, formatYuan, yuanToFen } from '@/utils/number'
import { checkPermi } from '@/utils/permission'
import { usePriceCalculate } from '@/views/tms/hooks/use-price-calculate'
import { formatMeasure, getMeasurePrecision, getMeasureUnit } from '@/views/tms/utils'

import { CapacityFields, StopEditor } from '../../components'
import { buildLoaded } from '../../utils'
import CheckResult from './check-result.vue'

defineOptions({ name: 'TmsDispatchCreateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const step = ref(0)
const basket = ref<DispatchBasketItem[]>([])
const stops = ref<TmsTripStopCreateReqVO[]>([])
const checkResult = ref<TmsDispatchCheckRespVO>()
const warningConfirmed = ref(false)
const defaultData: Partial<TmsTripCreateReqVO> & TripCapacity = { outsourced: false }
const formData = ref<Partial<TmsTripCreateReqVO> & TripCapacity>({ ...defaultData }) // 干线应付以元为单位
const { calcLoading, priceFormula, calculate, clearPrice } = usePriceCalculate(
  formData,
  'payableAmount'
)
const formRules = reactive<FormRules>({
  carrierId: [{ required: true, message: '承运商不能为空', trigger: 'change' }],
  vehicleId: [{ required: true, message: '主车不能为空', trigger: 'change' }],
  driverId: [{ required: true, message: '司机不能为空', trigger: 'change' }],
  planDepartTime: [{ required: true, message: '计划发车时间不能为空', trigger: 'change' }]
})
const requesting = computed(() => formLoading.value || calcLoading.value)
const costVisible = computed(() => checkPermi(['tms:trip:update-cost']))
const orderNoMap = computed(() =>
  Object.fromEntries(basket.value.map((item) => [item.order.id, item.order.no]))
)
const summary = computed(() => ({
  weight: basket.value.reduce((sum, item) => sum + (item.loadedWeight || 0), 0),
  volume: basket.value.reduce((sum, item) => sum + (item.loadedVolume || 0), 0),
  count: basket.value.reduce((sum, item) => sum + (item.loadedCount || 0), 0)
}))
const payableText = computed(() => {
  const { payableAmount } = formData.value
  return payableAmount == null ? '未填写' : `${formatYuan(payableAmount)} 元`
})
const submitDisabled = computed(
  () =>
    formLoading.value ||
    !checkResult.value ||
    checkResult.value.errors.length > 0 ||
    (checkResult.value.warnings.length > 0 && !warningConfirmed.value)
)

/** 打开向导 */
function open(items: DispatchBasketItem[]) {
  resetForm()
  dialogVisible.value = true
  basket.value = items
}

/** 请求返回前不允许关闭，避免结果写入重新打开的弹窗 */
function handleBeforeClose(done: () => void) {
  if (!requesting.value) {
    done()
  }
}

/** 主计量变化时，按比例换算辅助计量 */
function handleMeasureChange(item: DispatchBasketItem) {
  Object.assign(item, buildLoaded(item.order, item.loadedMeasure || 0))
}

/** 构建请求数据 */
function buildReqVO(): TmsTripCreateReqVO {
  const { payableAmount } = formData.value
  return {
    ...formData.value,
    payableAmount: payableAmount == null ? undefined : yuanToFen(payableAmount),
    orders: basket.value.map((item) => ({
      orderId: item.order.id,
      loadedMeasure: item.loadedMeasure,
      loadedWeight: item.loadedWeight,
      loadedVolume: item.loadedVolume,
      loadedCount: item.loadedCount
    })),
    stops: stops.value,
    confirmWarnings: warningConfirmed.value
  } as TmsTripCreateReqVO
}

/** 下一步 */
async function handleNext() {
  formLoading.value = true
  try {
    if (step.value === 0) {
      // 校验运力和实装量，并生成经停站
      const valid = await formRef.value?.validate(() => undefined)
      if (!valid) {
        return
      }
      const invalid = basket.value.find((item) => !item.loadedMeasure)
      if (invalid) {
        message.warning(`请填写订单 ${invalid.order.no} 的本车实装量`)
        return
      }
      if (stops.value.length === 0) {
        stops.value = await generateStops(basket.value.map((item) => item.order.id))
      }
    } else {
      // 使用与派单相同的规则校验
      warningConfirmed.value = false
      checkResult.value = await checkTrip(buildReqVO())
    }
    step.value += 1
  } finally {
    formLoading.value = false
  }
}

/** 计价条件变化时，撤回协议和带出的金额 */
watch(
  () => {
    const { outsourced, carrierId, vehicleId, trailerId, driverId, planDepartTime } = formData.value
    const route = stops.value.map((stop) => [stop.type, stop.areaId])
    const loaded = basket.value.map((item) => item.loadedMeasure)
    return JSON.stringify([
      outsourced,
      carrierId,
      vehicleId,
      trailerId,
      driverId,
      planDepartTime,
      route,
      loaded
    ])
  },
  () => {
    if (step.value === 1 && formData.value.priceAgreementId) {
      message.warning('计价路线已变化，原协议报价已清空，请返回上一步重新试算')
    }
    clearPrice(true)
  },
  { flush: 'sync' }
)

/** 按实际配载、挂车和站序试算干线应付；试算期间不能修改计价条件 */
async function handleCalculate() {
  const data = formData.value
  if (
    !data.outsourced ||
    !data.carrierId ||
    !data.vehicleId ||
    !data.driverId ||
    !data.planDepartTime
  ) {
    message.warning('请先选择承运商、主车、司机和计划发车时间')
    return
  }
  await calculate(async () => {
    if (stops.value.length === 0) {
      stops.value = await generateStops(basket.value.map((item) => item.order.id))
    }
    return calculateTripPrice(buildReqVO())
  })
}

/** 确认派单 */
async function submitForm() {
  formLoading.value = true
  try {
    await createTrip(buildReqVO())
    message.success('派车单创建成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  step.value = 0
  basket.value = []
  stops.value = []
  checkResult.value = undefined
  warningConfirmed.value = false
  priceFormula.value = ''
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开向导 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :before-close="handleBeforeClose"
    title="新建派车单"
    width="960px"
  >
    <ElSteps :active="step" class="mb-24px" finish-status="success" simple>
      <ElStep title="配载与运力" />
      <ElStep title="经停站编排" />
      <ElStep title="校验确认" />
    </ElSteps>
    <div v-show="step === 0">
      <ElForm
        ref="formRef"
        v-loading="formLoading"
        :model="formData"
        :rules="formRules"
        label-width="120px"
      >
        <ElTable :data="basket" border class="mb-16px">
          <ElTableColumn align="center" label="订单号" min-width="170" prop="order.no" />
          <ElTableColumn align="center" label="货主" min-width="140" prop="order.customerName" />
          <ElTableColumn align="right" label="剩余可派" width="130">
            <template #default="{ row }">
              {{ formatMeasure(row.order.remainingMeasure, row.order.measureType) }}
            </template>
          </ElTableColumn>
          <ElTableColumn label="本车实装" width="180">
            <template #default="{ row }">
              <div class="flex items-center gap-8px">
                <ElInputNumber
                  v-model="row.loadedMeasure"
                  :controls="false"
                  :disabled="calcLoading"
                  :max="row.order.remainingMeasure"
                  :min="0"
                  :precision="getMeasurePrecision(row.order.measureType)"
                  class="!w-full"
                  @change="handleMeasureChange(row)"
                />
                <span>{{ getMeasureUnit(row.order.measureType) }}</span>
              </div>
            </template>
          </ElTableColumn>
        </ElTable>
        <ElRow :gutter="20">
          <CapacityFields
            v-model="formData"
            :disabled="calcLoading"
            :plan-depart-time="formData.planDepartTime"
          />
          <ElCol :span="12">
            <ElFormItem label="计划发车" prop="planDepartTime">
              <ElDatePicker
                v-model="formData.planDepartTime"
                :disabled="calcLoading"
                class="!w-1/1"
                placeholder="请选择计划发车"
                type="datetime"
                value-format="x"
              />
            </ElFormItem>
          </ElCol>
          <ElCol v-if="costVisible" :span="24">
            <ElFormItem label="干线应付(元)" prop="payableAmount">
              <div class="w-1/1 flex gap-8px">
                <ElInputNumber
                  v-model="formData.payableAmount"
                  :controls="false"
                  :disabled="calcLoading"
                  :min="0"
                  :precision="2"
                  class="!w-full"
                  placeholder="留空则不生成应付，可在派车单中补录"
                  @change="clearPrice()"
                />
                <ElButton
                  v-if="formData.outsourced"
                  v-hasPermi="['tms:price-agreement:calculate']"
                  :loading="calcLoading"
                  plain
                  type="primary"
                  @click="handleCalculate"
                >
                  试算协议价
                </ElButton>
              </div>
              <span v-if="priceFormula" class="text-12px text-gray-500">{{ priceFormula }}</span>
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
    </div>
    <div v-if="step === 1" v-loading="formLoading">
      <div class="mb-12px text-12px text-gray-500">
        同类型、同地址的站点已自动合并；拖动或上移下移调整顺序，每个订单必须先装后卸
      </div>
      <StopEditor v-model="stops" :order-no-map="orderNoMap" />
    </div>
    <div v-if="step === 2 && checkResult" v-loading="formLoading">
      <CheckResult :result="checkResult" />
      <ElCheckbox
        v-if="checkResult.warnings.length && !checkResult.errors.length"
        v-model="warningConfirmed"
      >
        我已确认以上提醒，继续派单
      </ElCheckbox>
      <ElDivider content-position="left">
        配载汇总：{{ formatCount(summary.weight) }} 吨 · {{ formatCount(summary.volume) }} 方 ·
        {{ summary.count }} 件
      </ElDivider>
      <div v-if="costVisible" class="mb-12px">
        <span>干线应付：{{ payableText }}</span>
        <span v-if="priceFormula" class="ml-8px text-gray-500">{{ priceFormula }}</span>
      </div>
      <ElTable :data="basket" border>
        <ElTableColumn align="center" label="订单号" prop="order.no" min-width="170" />
        <ElTableColumn align="center" label="货主" prop="order.customerName" min-width="160" />
        <ElTableColumn align="right" label="本车实装" width="140">
          <template #default="{ row }">
            {{ formatMeasure(row.loadedMeasure, row.order.measureType) }}
          </template>
        </ElTableColumn>
      </ElTable>
    </div>
    <template #footer>
      <ElButton v-if="step > 0" :disabled="formLoading" @click="step -= 1">上一步</ElButton>
      <ElButton
        v-if="step < 2"
        :disabled="calcLoading"
        :loading="formLoading"
        type="primary"
        @click="handleNext"
      >
        下一步
      </ElButton>
      <ElButton v-else :disabled="submitDisabled" type="primary" @click="submitForm">
        确认派单
      </ElButton>
      <ElButton :disabled="requesting" @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
