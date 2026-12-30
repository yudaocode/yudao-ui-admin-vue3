<!-- 费用增补和扣款弹窗：费用列表、派车单共用 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsTripRespVO } from '@/api/tms/dispatch/trip'
import type { TmsFeeCreateReqVO, TmsFeeUpdateReqVO } from '@/api/tms/finance/fee'

import { createFee, getFee, updateFee } from '@/api/tms/finance/fee'
import { calculatePriceByTrip } from '@/api/tms/order/price-agreement'
import { cloneDeep } from '@/utils'
import {
  DICT_TYPE,
  TmsFeeDeductOptions,
  TmsFeeDirectionEnum,
  TmsFeeSharedOptions,
  TmsFeeTypeEnum,
  TmsPartyTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { fenToYuan, yuanToFen } from '@/utils/number'
import { TripRemoteSelect } from '@/views/tms/dispatch/trip/components'
import { OrderRemoteSelect } from '@/views/tms/order/order/components'
import { usePriceCalculate } from '@/views/tms/utils'

import { PartySelect } from '../../components'

defineOptions({ name: 'TmsFeeForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => (formData.value.id ? '编辑增补/扣款' : '记增补/扣款'))
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const targetNo = ref('') // 归属单号，编辑或从派车单进入时不能修改
const defaultData: Partial<TmsFeeCreateReqVO & TmsFeeUpdateReqVO> & {
  deduct: boolean // 是否扣款
  shared: boolean // 是否车次共享应付
} = {
  direction: TmsFeeDirectionEnum.RECEIVABLE,
  deduct: false,
  shared: false,
  voucherUrls: []
}
const formData = ref<typeof defaultData>(cloneDeep(defaultData)) // 金额以元为单位填写正数，提交时按增补、扣款转换正负
const { calcLoading, priceFormula, calculate, clearPrice } = usePriceCalculate(formData, 'amount')
const isReceivable = computed(() => formData.value.direction === TmsFeeDirectionEnum.RECEIVABLE)
const formRules = computed<FormRules>(() => ({
  orderId: [{ required: true, message: '订单不能为空', trigger: 'change' }],
  tripId: [{ required: true, message: '派车单不能为空', trigger: 'change' }],
  partyId: [{ required: true, message: '往来方不能为空', trigger: 'change' }],
  feeType: [{ required: true, message: '费用类型不能为空', trigger: 'change' }],
  amount: [{ required: true, message: '金额不能为空', trigger: 'blur' }],
  occurTime: [{ required: true, message: '发生时间不能为空', trigger: 'change' }],
  remark: [{ required: true, message: '备注不能为空', trigger: 'blur' }]
}))
const feeTypeOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.TMS_FEE_TYPE).filter(
    (dict) => dict.value !== TmsFeeTypeEnum.EXCEPTION
  )
) // 异常理赔只能由定责产生
const partyTypeOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.TMS_PARTY_TYPE).filter(
    (dict) => dict.value !== TmsPartyTypeEnum.CUSTOMER
  )
) // 应付费用的往来方不能是货主

/** 切换方向、归属时，清空不再适用的字段 */
function handleTargetChange() {
  if (isReceivable.value) {
    formData.value.shared = false
    formData.value.partyType = undefined
  }
  formData.value.orderId = undefined
  formData.value.tripId = undefined
  formData.value.partyId = undefined
  nextTick(() => formRef.value?.clearValidate())
}

/** 按协议试算干线运费，往来方为本车承运商 */
async function handleCalculate() {
  formData.value.feeType = TmsFeeTypeEnum.FREIGHT
  formData.value.deduct = false
  formData.value.partyType = undefined
  formData.value.partyId = undefined
  await calculate(() => calculatePriceByTrip(formData.value.tripId!))
}

/** 费用信息变化时，撤回协议和带出的金额 */
watch(
  () => [
    formData.value.tripId,
    formData.value.partyType,
    formData.value.feeType,
    formData.value.deduct
  ],
  () => clearPrice(true),
  { flush: 'sync' }
)

/** 打开表单，传入派车单时记该车次的共享应付 */
async function open(direction: number, id?: number, trip?: TmsTripRespVO) {
  resetForm()
  dialogVisible.value = true
  targetNo.value = trip?.no || ''
  formData.value.direction = direction
  formData.value.shared = !!trip
  formData.value.tripId = trip?.id
  formData.value.occurTime = Date.now()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getFee(id)
    if (!data) {
      message.error('费用不存在')
      dialogVisible.value = false
      return
    }
    targetNo.value = data.orderNo || data.tripNo || ''
    formData.value = {
      ...data,
      deduct: data.amount < 0,
      shared: data.direction === TmsFeeDirectionEnum.PAYABLE && !data.orderId,
      amount: fenToYuan(Math.abs(data.amount)),
      voucherUrls: data.voucherUrls || []
    }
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
    const { id, amount, deduct } = formData.value
    const data = { ...formData.value, amount: yuanToFen(amount!) * (deduct ? -1 : 1) }
    if (id) {
      await updateFee(data as TmsFeeUpdateReqVO)
    } else {
      await createFee(data as TmsFeeCreateReqVO)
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
  targetNo.value = ''
  priceFormula.value = ''
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="720px">
    <ElForm
      ref="formRef"
      v-loading="formLoading || calcLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="100px"
    >
      <ElRow :gutter="20">
        <ElCol v-if="targetNo" :span="24">
          <ElFormItem label="归属">
            <template v-if="formData.id" #label>
              <Tooltip message="归属和往来方不能修改，填错请删除重录" title="归属" />
            </template>
            {{ formData.shared ? '车次共享' : '订单直属' }}：{{ targetNo }}
          </ElFormItem>
        </ElCol>
        <template v-else>
          <ElCol :span="12">
            <ElFormItem label="方向" prop="direction">
              <ElRadioGroup v-model="formData.direction" @change="handleTargetChange">
                <ElRadio
                  v-for="dict in getIntDictOptions(DICT_TYPE.TMS_FEE_DIRECTION)"
                  :key="dict.value"
                  :value="dict.value"
                >
                  {{ dict.label }}
                </ElRadio>
              </ElRadioGroup>
            </ElFormItem>
          </ElCol>
          <ElCol v-if="!isReceivable" :span="12">
            <ElFormItem label="归属" prop="shared">
              <ElRadioGroup v-model="formData.shared" @change="handleTargetChange">
                <ElRadio
                  v-for="item in TmsFeeSharedOptions"
                  :key="String(item.value)"
                  :value="item.value"
                >
                  {{ item.label }}
                </ElRadio>
              </ElRadioGroup>
            </ElFormItem>
          </ElCol>
          <ElCol v-if="formData.shared" :span="24">
            <ElFormItem label="派车单" prop="tripId">
              <TripRemoteSelect v-model="formData.tripId" />
            </ElFormItem>
          </ElCol>
          <ElCol v-else :span="24">
            <ElFormItem label="运输订单" prop="orderId">
              <OrderRemoteSelect v-model="formData.orderId" />
            </ElFormItem>
          </ElCol>
        </template>
        <template v-if="!formData.id && !isReceivable">
          <ElCol :span="24">
            <ElFormItem label="往来方类型" prop="partyType">
              <ElRadioGroup v-model="formData.partyType" @change="formData.partyId = undefined">
                <ElRadio :value="undefined">
                  {{ formData.shared ? '默认（承运商或司机）' : '无往来方，仅计入毛利' }}
                </ElRadio>
                <ElRadio v-for="dict in partyTypeOptions" :key="dict.value" :value="dict.value">
                  {{ dict.label }}
                </ElRadio>
              </ElRadioGroup>
            </ElFormItem>
          </ElCol>
          <ElCol v-if="formData.partyType" :span="24">
            <ElFormItem label="往来方" prop="partyId">
              <PartySelect v-model="formData.partyId" :party-type="formData.partyType" />
            </ElFormItem>
          </ElCol>
        </template>
        <ElCol :span="12">
          <ElFormItem label="费用类型" prop="feeType">
            <ElSelect v-model="formData.feeType" class="w-1/1" placeholder="请选择费用类型">
              <ElOption
                v-for="dict in feeTypeOptions"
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
        <ElCol :span="12">
          <ElFormItem label="增补/扣款" prop="deduct">
            <ElRadioGroup v-model="formData.deduct">
              <ElRadio
                v-for="item in TmsFeeDeductOptions"
                :key="String(item.value)"
                :value="item.value"
              >
                {{ item.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="金额(元)" prop="amount">
            <div class="w-1/1 flex gap-8px">
              <ElInputNumber
                v-model="formData.amount"
                :controls="false"
                :min="0.01"
                :precision="2"
                :value-on-clear="null"
                class="!w-full"
                placeholder="请输入正数"
                @change="clearPrice()"
              />
              <ElButton
                v-if="!formData.id && formData.shared"
                v-hasPermi="['tms:price-agreement:calculate']"
                :disabled="!formData.tripId"
                :loading="calcLoading"
                plain
                type="primary"
                @click="handleCalculate"
              >
                试算协议价
              </ElButton>
            </div>
            <div v-if="priceFormula" class="text-12px leading-20px text-gray-500">
              {{ priceFormula }}
            </div>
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
        <ElCol :span="24">
          <ElFormItem label="凭证" prop="voucherUrls">
            <ImageUpload v-model="formData.voucherUrls" :max-number="9" directory="tms" multiple />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading || calcLoading" type="primary" @click="submitForm">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
