<!-- TMS 受理货主自建订单弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  TmsOrderAcceptReqVO,
  TmsOrderCustomerCreditRespVO,
  TmsOrderDetailRespVO
} from '@/api/tms/order'

import { acceptOrder, getCustomerCredit, getOrder } from '@/api/tms/order'
import { calculatePrice } from '@/api/tms/order/price-agreement'
import { DICT_TYPE, TmsFeeDirectionEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import { formatFenToYuan, yuanToFen } from '@/utils/number'
import { usePriceCalculate } from '@/views/tms/hooks/use-price-calculate'
import { formatMeasure } from '@/views/tms/utils'

defineOptions({ name: 'TmsOrderAcceptForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const credit = ref<TmsOrderCustomerCreditRespVO>()
const order = ref<TmsOrderDetailRespVO>()
const defaultData: Partial<TmsOrderAcceptReqVO> = { receivableAmount: undefined }
const formData = ref<Partial<TmsOrderAcceptReqVO>>({ ...defaultData }) // 金额以元为单位
const { calcLoading, priceFormula, calculate, clearPrice } = usePriceCalculate(
  formData,
  'receivableAmount'
)
const formRules = reactive<FormRules>({
  receivableAmount: [{ required: true, message: '计划应收不能为空', trigger: 'blur' }]
})

/** 打开表单 */
async function open(id: number) {
  resetForm()
  dialogVisible.value = true
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getOrder(id)
    if (!data) {
      message.error('运输订单不存在')
      dialogVisible.value = false
      return
    }
    order.value = data
    credit.value = await getCustomerCredit(data.customerId)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 试算协议价 */
async function handleCalculate() {
  const data = order.value!
  await calculate(() =>
    calculatePrice({
      direction: TmsFeeDirectionEnum.RECEIVABLE,
      partnerId: data.customerId,
      bizDate: formatDate(new Date(), 'YYYY-MM-DD'),
      startAreaId: data.senderAreaId,
      endAreaId: data.receiverAreaId,
      goodsType: data.goodsType,
      vehicleType: data.requireVehicleType,
      count: data.plannedCount,
      weight: data.plannedWeight,
      volume: data.plannedVolume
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
    await acceptOrder({
      ...formData.value,
      receivableAmount: yuanToFen(formData.value.receivableAmount!)
    } as TmsOrderAcceptReqVO)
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
  order.value = undefined
  credit.value = undefined
  priceFormula.value = ''
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="受理货主订单" width="760px">
    <div v-loading="formLoading">
      <ElAlert
        v-if="credit?.exceeded"
        :closable="false"
        :title="`授信预警：未结清应收 ${formatFenToYuan(credit.usedAmount)} 元，超过授信额度 ${formatFenToYuan(credit.creditLimit)} 元，仍可受理`"
        class="!mb-16px"
        show-icon
        type="warning"
      />
      <ElDescriptions v-if="order" :column="2" border class="mb-16px" label-width="110px">
        <ElDescriptionsItem label="订单号">{{ order.no }}</ElDescriptionsItem>
        <ElDescriptionsItem label="货主">{{ order.customerName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="业务模式">
          <DictTag :type="DICT_TYPE.TMS_TRANSPORT_MODE" :value="order.transportMode" />
        </ElDescriptionsItem>
        <ElDescriptionsItem label="计划量">
          {{ formatMeasure(order.plannedMeasure, order.measureType) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="发货地址">
          {{ `${order.senderAreaName} ${order.senderAddress}` }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="收货地址">
          {{ `${order.receiverAreaName} ${order.receiverAddress}` }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="要求提货时间">
          {{ formatDateTime(order.requirePickupTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="要求送达时间">
          {{ formatDateTime(order.requireDeliveryTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="货主备注" :span="2">
          {{ order.customerRemark }}
        </ElDescriptionsItem>
      </ElDescriptions>
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="130px">
        <ElFormItem label="计划应收(元)" prop="receivableAmount">
          <template #label>
            <Tooltip message="受理后订单进入待调度，并按此金额生成应收运费" title="计划应收(元)" />
          </template>
          <div class="w-1/1 flex gap-8px">
            <ElInputNumber
              v-model="formData.receivableAmount"
              :controls="false"
              :min="0"
              :precision="2"
              class="!w-full"
              :disabled="calcLoading"
              placeholder="请输入计划应收"
              @change="clearPrice()"
            />
            <ElButton
              v-hasPermi="['tms:order:create']"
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
      </ElForm>
    </div>
    <template #footer>
      <ElButton :disabled="formLoading || calcLoading" type="primary" @click="submitForm">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
