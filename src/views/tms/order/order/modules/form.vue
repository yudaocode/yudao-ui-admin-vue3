<!-- TMS 运输订单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsOrderCustomerCreditRespVO, TmsOrderSaveReqVO } from '@/api/tms/order'
import type { TmsCustomerRespVO } from '@/api/tms/md/customer'
import type { TmsCustomerAddressRespVO } from '@/api/tms/md/customer/address'

import { createOrder, getCustomerCredit, getOrder, updateOrder } from '@/api/tms/order'
import { calculatePrice } from '@/api/tms/order/price-agreement'
import { getCustomerAddressList } from '@/api/tms/md/customer/address'
import { cloneDeep } from '@/utils'
import {
  ADDRESS_TYPE_LOAD,
  ADDRESS_TYPE_UNLOAD,
  DICT_TYPE,
  TmsFeeDirectionEnum,
  TmsMeasureTypeEnum,
  TmsOrderSourceTypeEnum,
  TmsOrderStatusEnum,
  TmsSettlementStatusEnum,
  TmsTransportModeEnum
} from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { fenToYuan, formatFenToYuan, yuanToFen } from '@/utils/number'
import { CustomerSelect } from '@/views/tms/md/customer/components'
import { usePriceCalculate } from '@/views/tms/utils'

import { OrderAddressFields, OrderItemForm } from '../components'

defineOptions({ name: 'TmsOrderForm' })

const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => {
  if (remarkOnly.value) {
    return '修改运输订单备注'
  }
  return `${formData.value.id ? '编辑' : '新增'}运输订单`
})
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const remarkOnly = ref(false) // 是否只能修改内部备注
const priceLocked = ref(false) // 是否已结算锁价
const shipperOrder = ref(false) // 是否货主自建，不能更换货主
const waitingAccept = ref(false) // 是否待受理，应收在受理时确定
const credit = ref<TmsOrderCustomerCreditRespVO>()
const addressList = ref<TmsCustomerAddressRespVO[]>([])
const senderAddressId = ref<number>()
const receiverAddressId = ref<number>()
const senderAddressRef = ref<InstanceType<typeof OrderAddressFields>>()
const receiverAddressRef = ref<InstanceType<typeof OrderAddressFields>>()
const defaultData: Partial<TmsOrderSaveReqVO> & Pick<TmsOrderSaveReqVO, 'items'> = {
  transportMode: TmsTransportModeEnum.FTL,
  measureType: TmsMeasureTypeEnum.WEIGHT,
  items: [{ goodsName: '', count: 1, weight: 0, volume: 0 }]
}
const formData = ref<typeof defaultData>(cloneDeep(defaultData)) // 金额以元为单位
const { calcLoading, priceFormula, calculate, clearPrice } = usePriceCalculate(
  formData,
  'receivableAmount'
)
const formRules = reactive<FormRules>({
  customerId: [{ required: true, message: '货主不能为空', trigger: 'change' }],
  transportMode: [{ required: true, message: '业务模式不能为空', trigger: 'change' }],
  measureType: [{ required: true, message: '主计量维度不能为空', trigger: 'change' }],
  senderName: [{ required: true, message: '发货单位不能为空', trigger: 'blur' }],
  senderMobile: [{ required: true, message: '发货联系电话不能为空', trigger: 'blur' }],
  senderAreaId: [{ required: true, message: '发货地区不能为空', trigger: 'change' }],
  senderAddress: [{ required: true, message: '发货详细地址不能为空', trigger: 'blur' }],
  receiverName: [{ required: true, message: '收货单位不能为空', trigger: 'blur' }],
  receiverMobile: [{ required: true, message: '收货联系电话不能为空', trigger: 'blur' }],
  receiverAreaId: [{ required: true, message: '收货地区不能为空', trigger: 'change' }],
  receiverAddress: [{ required: true, message: '收货详细地址不能为空', trigger: 'blur' }]
})
const isBulk = computed(() => formData.value.transportMode === TmsTransportModeEnum.BULK)
const manualPrice = computed(
  () => formData.value.receivableAmount !== undefined && !formData.value.priceAgreementId
)
const senderAddressList = computed(() =>
  addressList.value.filter((item) => item.addressType !== ADDRESS_TYPE_UNLOAD)
)
const receiverAddressList = computed(() =>
  addressList.value.filter((item) => item.addressType !== ADDRESS_TYPE_LOAD)
)

/** 打开表单，onlyRemark 为 true 时只能修改内部备注 */
async function open(id?: number, onlyRemark = false) {
  resetForm()
  dialogVisible.value = true
  remarkOnly.value = onlyRemark
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getOrder(id)
    if (!data) {
      message.error('运输订单不存在')
      dialogVisible.value = false
      return
    }
    formData.value = {
      ...data,
      receivableAmount: fenToYuan(data.receivableAmount),
      items: data.items.map((item) => ({
        ...item,
        amount: item.amount == null ? undefined : fenToYuan(item.amount)
      }))
    }
    priceLocked.value = data.settlementStatus !== TmsSettlementStatusEnum.NONE
    shipperOrder.value = data.sourceType === TmsOrderSourceTypeEnum.SHIPPER
    waitingAccept.value = data.status === TmsOrderStatusEnum.PENDING_ACCEPT
    if (!onlyRemark) {
      addressList.value = await getCustomerAddressList(data.customerId)
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 切换货主：带出结算方式、常用地址和授信 */
async function handleCustomerChange(customer?: TmsCustomerRespVO) {
  senderAddressId.value = undefined
  receiverAddressId.value = undefined
  addressList.value = []
  credit.value = undefined
  clearPrice()
  if (!customer) {
    return
  }
  formData.value.settlementMethod = customer.settlementMethod
  const [addresses, customerCredit] = await Promise.all([
    getCustomerAddressList(customer.id),
    formData.value.id ? Promise.resolve(undefined) : getCustomerCredit(customer.id)
  ])
  // 连续切换货主时，只采用最后一次的结果
  if (formData.value.customerId !== customer.id) {
    return
  }
  addressList.value = addresses
  credit.value = customerCredit
  // 带出默认的装货地址、卸货地址
  senderAddressRef.value?.select(senderAddressList.value.find((item) => item.defaultStatus))
  receiverAddressRef.value?.select(receiverAddressList.value.find((item) => item.defaultStatus))
}

/** 大宗按每车回单的重量结算，主计量只能是重量 */
function handleTransportModeChange() {
  if (isBulk.value) {
    formData.value.measureType = TmsMeasureTypeEnum.WEIGHT
  }
}

/** 汇总货物明细 */
function sumItems(field: 'count' | 'volume' | 'weight') {
  const sum = formData.value.items.reduce((total, item) => total + (item[field] || 0), 0)
  return Number(sum.toFixed(3))
}

/** 试算协议价 */
async function handleCalculate() {
  // 校验试算条件
  const valid = await formRef.value?.validateField(
    ['customerId', 'senderAreaId', 'receiverAreaId'],
    () => undefined
  )
  if (!valid) {
    return
  }
  const data = formData.value
  await calculate(() =>
    calculatePrice({
      direction: TmsFeeDirectionEnum.RECEIVABLE,
      partnerId: data.customerId!,
      bizDate: formatDate(new Date(), 'YYYY-MM-DD'),
      startAreaId: data.senderAreaId,
      endAreaId: data.receiverAreaId,
      goodsType: data.goodsType,
      vehicleType: data.requireVehicleType,
      count: sumItems('count'),
      weight: sumItems('weight'),
      volume: sumItems('volume')
    })
  )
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
    const { receivableAmount } = formData.value
    const data = {
      ...formData.value,
      receivableAmount: receivableAmount == null ? undefined : yuanToFen(receivableAmount),
      items: formData.value.items.map((item) => ({
        ...item,
        amount: item.amount == null ? undefined : yuanToFen(item.amount)
      }))
    } as TmsOrderSaveReqVO
    if (data.id) {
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
  remarkOnly.value = false
  priceLocked.value = false
  shipperOrder.value = false
  waitingAccept.value = false
  priceFormula.value = ''
  credit.value = undefined
  addressList.value = []
  senderAddressId.value = undefined
  receiverAddressId.value = undefined
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" :width="remarkOnly ? '520px' : '1200px'">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="130px"
    >
      <ElRow :gutter="20">
        <template v-if="!remarkOnly">
          <ElCol v-if="credit?.exceeded" :span="24">
            <ElAlert
              :closable="false"
              :title="`授信预警：该货主未结清应收 ${formatFenToYuan(credit.usedAmount)} 元，已超过授信额度 ${formatFenToYuan(credit.creditLimit)} 元；仍可下单`"
              class="!mb-16px"
              show-icon
              type="warning"
            />
          </ElCol>
          <ElCol :span="24"><ElDivider content-position="left">基础与业务模式</ElDivider></ElCol>
          <ElCol :span="8">
            <ElFormItem label="货主" prop="customerId">
              <CustomerSelect
                v-model="formData.customerId"
                :disabled="shipperOrder"
                @change="handleCustomerChange"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="业务模式" prop="transportMode">
              <ElSelect
                v-model="formData.transportMode"
                class="!w-full"
                placeholder="请选择业务模式"
                @change="handleTransportModeChange"
              >
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.TMS_TRANSPORT_MODE)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="主计量维度" prop="measureType">
              <ElSelect
                v-model="formData.measureType"
                :disabled="isBulk"
                class="w-1/1"
                placeholder="请选择主计量维度"
              >
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.TMS_MEASURE_TYPE)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="外部单号" prop="sourceNo">
              <ElInput v-model="formData.sourceNo" maxlength="64" placeholder="请输入外部单号" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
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
          <ElCol :span="8">
            <ElFormItem label="车型要求" prop="requireVehicleType">
              <ElSelect
                v-model="formData.requireVehicleType"
                clearable
                class="w-1/1"
                placeholder="请选择车型要求"
              >
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.TMS_VEHICLE_TYPE)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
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
          <ElCol :span="8">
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

          <ElCol :span="24">
            <ElDivider content-position="left">发货方</ElDivider>
            <OrderAddressFields
              ref="senderAddressRef"
              v-model="formData"
              v-model:address-id="senderAddressId"
              :addresses="senderAddressList"
              always-editable
              label="发货"
              prefix="sender"
            />
          </ElCol>
          <ElCol :span="24">
            <ElDivider content-position="left">收货方</ElDivider>
            <OrderAddressFields
              ref="receiverAddressRef"
              v-model="formData"
              v-model:address-id="receiverAddressId"
              :addresses="receiverAddressList"
              always-editable
              label="收货"
              prefix="receiver"
            />
          </ElCol>

          <ElCol :span="24"><ElDivider content-position="left">货物明细</ElDivider></ElCol>
          <ElCol :span="24" class="mb-16px">
            <OrderItemForm v-model="formData.items" />
          </ElCol>

          <ElCol :span="24"><ElDivider content-position="left">计价与结算</ElDivider></ElCol>
          <ElCol v-if="!waitingAccept" :span="12">
            <ElFormItem label="计划应收(元)" prop="receivableAmount">
              <template #label>
                <Tooltip message="货量、线路变化后请重新试算" title="计划应收(元)" />
              </template>
              <div class="w-1/1 flex items-center gap-8px">
                <ElInputNumber
                  v-model="formData.receivableAmount"
                  @change="clearPrice()"
                  :controls="false"
                  :disabled="priceLocked"
                  :min="0"
                  :precision="2"
                  class="!w-full"
                  placeholder="试算带出或手工议价"
                />
                <ElButton
                  :disabled="priceLocked"
                  v-hasPermi="['tms:order:create']"
                  :loading="calcLoading"
                  plain
                  type="primary"
                  @click="handleCalculate"
                >
                  试算协议价
                </ElButton>
                <ElTag v-if="manualPrice" type="warning">人工议价</ElTag>
              </div>
              <span v-if="priceLocked || priceFormula" class="text-12px text-gray-500">
                {{ priceLocked ? '已结算锁价，调整请走费用管理' : priceFormula }}
              </span>
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="结算方式" prop="settlementMethod">
              <ElSelect
                v-model="formData.settlementMethod"
                class="w-1/1"
                placeholder="请选择结算方式"
              >
                <ElOption
                  v-for="dict in getIntDictOptions(DICT_TYPE.TMS_SETTLEMENT_METHOD)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
          </ElCol>
          <ElCol :span="24">
            <ElFormItem label="货主可见备注" prop="customerRemark">
              <ElInput
                v-model="formData.customerRemark"
                maxlength="512"
                placeholder="货主门户可以看到，请勿填写内部信息"
              />
            </ElFormItem>
          </ElCol>
        </template>
        <ElCol :span="24">
          <ElFormItem label="内部备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              :rows="2"
              maxlength="512"
              placeholder="请输入内部备注"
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
