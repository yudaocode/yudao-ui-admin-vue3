<!-- 登记收付款并核销对账单弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsPaymentCandidateRespVO, TmsPaymentCreateReqVO } from '@/api/tms/finance/payment'

import { createPayment, getCandidateStatementList } from '@/api/tms/finance/payment'
import { cloneDeep } from '@/utils'
import {
  DICT_TYPE,
  PAYMENT_METHOD_BANK,
  TmsFeeDirectionEnum,
  TmsPartyTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { fenToYuan, formatFenToYuan, yuanToFen } from '@/utils/number'

import { PartySelect } from '../../components'

/** 待核销对账单行 */
interface StatementRow extends TmsPaymentCandidateRespVO {
  amountYuan?: number // 本次核销金额，单位：元
}

/** 打开参数：从对账单进入时，带上往来方和对账单 */
interface OpenOptions {
  id?: number // 对账单编号
  partyId?: number // 往来方编号
  partyType: number // 往来方类型，参见 TmsPartyTypeEnum 枚举
}

defineOptions({ name: 'TmsPaymentForm' })

const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => (isReceive.value ? '登记收款核销' : '登记付款核销'))
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const statementLoading = ref(false)
const statements = ref<StatementRow[]>([])
const defaultData: Partial<TmsPaymentCreateReqVO> = {
  partyType: TmsPartyTypeEnum.CUSTOMER,
  paymentMethod: PAYMENT_METHOD_BANK,
  voucherUrls: []
}
const formData = ref<Partial<TmsPaymentCreateReqVO>>(cloneDeep(defaultData)) // 金额以元为单位
const formRules = reactive<FormRules>({
  partyId: [{ required: true, message: '往来方不能为空', trigger: 'change' }],
  amount: [{ required: true, message: '金额不能为空', trigger: 'blur' }],
  paymentMethod: [{ required: true, message: '收付方式不能为空', trigger: 'change' }],
  paymentTime: [{ required: true, message: '收付时间不能为空', trigger: 'change' }]
})
const direction = computed(() =>
  formData.value.partyType === TmsPartyTypeEnum.CUSTOMER
    ? TmsFeeDirectionEnum.RECEIVABLE
    : TmsFeeDirectionEnum.PAYABLE
)
const isReceive = computed(() => direction.value === TmsFeeDirectionEnum.RECEIVABLE)
const totalAmount = computed(() => yuanToFen(formData.value.amount || 0))
const allocatedAmount = computed(() =>
  statements.value.reduce((sum, row) => sum + yuanToFen(row.amountYuan || 0), 0)
)
const remainAmount = computed(() => totalAmount.value - allocatedAmount.value)

/** 加载往来方的待核销对账单 */
async function loadStatements() {
  statements.value = []
  const { partyType, partyId } = formData.value
  if (!partyType || !partyId) {
    return
  }
  statementLoading.value = true
  try {
    statements.value = await getCandidateStatementList({
      direction: direction.value,
      partyType,
      partyId
    })
  } finally {
    statementLoading.value = false
  }
}

/** 切换往来方类型 */
function handlePartyTypeChange() {
  formData.value.partyId = undefined
  statements.value = []
}

/** 按到期日、单号的顺序，将资金分配到对账单 */
function handleAllocate() {
  let remain = totalAmount.value
  statements.value.forEach((row) => {
    const amount = Math.min(remain, row.unpaidAmount)
    row.amountYuan = amount > 0 ? fenToYuan(amount) : undefined
    remain -= amount
  })
}

/** 打开表单 */
async function open({ id, partyId, partyType }: OpenOptions) {
  resetForm()
  dialogVisible.value = true
  formData.value.partyType = partyType
  formData.value.partyId = partyId
  formData.value.paymentTime = Date.now()
  await loadStatements()
  // 从对账单进入时，默认核销该对账单的全部余额
  const row = statements.value.find((item) => item.id === id)
  if (row) {
    formData.value.amount = fenToYuan(row.unpaidAmount)
    row.amountYuan = fenToYuan(row.unpaidAmount)
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const items = statements.value
    .filter((row) => row.amountYuan)
    .map((row) => ({ statementId: row.id, amount: yuanToFen(row.amountYuan!) }))
  if (items.length === 0 || remainAmount.value !== 0) {
    message.warning('资金金额需要与本次核销合计一致，多出的资金请先完成对账再登记')
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await createPayment({
      ...formData.value,
      direction: direction.value,
      amount: totalAmount.value,
      items
    } as TmsPaymentCreateReqVO)
    message.success('核销成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  statements.value = []
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="960px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="往来方类型">
            <ElRadioGroup v-model="formData.partyType" @change="handlePartyTypeChange">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_PARTY_TYPE)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="往来方" prop="partyId">
            <PartySelect
              v-model="formData.partyId"
              :party-type="formData.partyType"
              @change="loadStatements"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem :label="isReceive ? '收款金额(元)' : '付款金额(元)'" prop="amount">
            <ElInputNumber
              v-model="formData.amount"
              :controls="false"
              :min="0.01"
              :precision="2"
              :value-on-clear="null"
              class="!w-1/1"
              placeholder="请输入金额"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="收付方式" prop="paymentMethod">
            <ElSelect v-model="formData.paymentMethod" class="w-1/1" placeholder="请选择收付方式">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_PAYMENT_METHOD)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="收付时间" prop="paymentTime">
            <ElDatePicker
              v-model="formData.paymentTime"
              class="!w-1/1"
              placeholder="请选择收付时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="银行流水号" prop="bankFlowNo">
            <ElInput v-model="formData.bankFlowNo" maxlength="64" placeholder="请输入银行流水号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="银行水单" prop="voucherUrls">
            <ImageUpload v-model="formData.voucherUrls" :max-number="9" directory="tms" multiple />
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
    <div class="mb-8px flex items-center justify-between">
      <span class="font-bold">待核销对账单</span>
      <ElButton :disabled="!totalAmount" plain type="primary" @click="handleAllocate">
        按到期日自动分配
      </ElButton>
    </div>
    <ElTable
      v-loading="statementLoading"
      :data="statements"
      border
      empty-text="没有已确认且未结清的对账单"
      max-height="280"
    >
      <ElTableColumn label="对账单号 / 账期" min-width="200">
        <template #default="{ row }">
          <div>{{ row.no }}</div>
          <div class="text-12px text-gray-500">{{ row.periodStart }} 至 {{ row.periodEnd }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="到期日" prop="dueDate" width="110" />
      <ElTableColumn align="right" label="净额(元)" prop="netAmount" width="120">
        <template #default="{ row }">
          {{ formatFenToYuan(row.netAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="已核销(元)" prop="paidAmount" width="120">
        <template #default="{ row }">
          {{ formatFenToYuan(row.paidAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="未核销(元)" prop="unpaidAmount" width="120">
        <template #default="{ row }">
          {{ formatFenToYuan(row.unpaidAmount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="本次核销(元)" width="160">
        <template #default="{ row }">
          <ElInputNumber
            v-model="row.amountYuan"
            :controls="false"
            :max="fenToYuan(row.unpaidAmount)"
            :min="0"
            :precision="2"
            :value-on-clear="null"
            class="!w-1/1"
          />
        </template>
      </ElTableColumn>
    </ElTable>
    <div class="mt-12px text-right">
      资金 {{ formatFenToYuan(totalAmount) }} － 已分配 {{ formatFenToYuan(allocatedAmount) }} ＝
      差额
      <b
        :class="
          remainAmount === 0 ? 'text-[var(--el-color-success)]' : 'text-[var(--el-color-danger)]'
        "
      >
        {{ formatFenToYuan(remainAmount) }}
      </b>
      元
    </div>
    <template #footer>
      <ElButton
        :disabled="remainAmount !== 0 || allocatedAmount === 0"
        :loading="formLoading"
        type="primary"
        @click="submitForm"
      >
        确认核销
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
