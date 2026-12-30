<!-- TMS 应收应付对账列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsStatementPageReqVO, TmsStatementRespVO } from '@/api/tms/finance/statement'

import {
  confirmStatement,
  deleteStatement,
  getStatementPage,
  unconfirmStatement
} from '@/api/tms/finance/statement'
import {
  DICT_TYPE,
  TmsCustomerConfirmStatusEnum,
  TmsFeeDirectionEnum,
  TmsPartyTypeEnum,
  TmsSettlementStatusEnum,
  TmsStatementStatusEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatFenToYuan } from '@/utils/number'

import { PartySelect } from '../components'
import { PaymentForm } from '../payment/components'
import StatementDetail from './modules/detail.vue'
import StatementForm from './modules/form.vue'

defineOptions({ name: 'TmsStatement' })

const message = useMessage()

const loading = ref(true)
const list = ref<TmsStatementRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsStatementPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  direction: TmsFeeDirectionEnum.RECEIVABLE,
  partyType: TmsPartyTypeEnum.CUSTOMER,
  no: undefined,
  partyId: undefined,
  status: undefined,
  settlementStatus: undefined,
  customerConfirmStatus: undefined,
  period: undefined
})
const queryFormRef = ref<FormInstance>()
const activeParty = ref(String(TmsPartyTypeEnum.CUSTOMER))
const isReceivable = computed(() => queryParams.direction === TmsFeeDirectionEnum.RECEIVABLE)
const formRef = ref<InstanceType<typeof StatementForm>>()
const detailRef = ref<InstanceType<typeof StatementDetail>>()
const paymentFormRef = ref<InstanceType<typeof PaymentForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getStatementPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 切换往来方页签：货主为应收，承运商和司机为应付 */
function handleTabChange() {
  queryParams.partyType = Number(activeParty.value)
  queryParams.direction =
    queryParams.partyType === TmsPartyTypeEnum.CUSTOMER
      ? TmsFeeDirectionEnum.RECEIVABLE
      : TmsFeeDirectionEnum.PAYABLE
  queryParams.partyId = undefined
  queryParams.customerConfirmStatus = undefined
  handleQuery()
}

/** 新增或编辑对账单 */
function handleForm(partyType: number, row?: TmsStatementRespVO) {
  return formRef.value?.open(partyType, row)
}

/** 核销对账单 */
function handlePayment(row: TmsStatementRespVO) {
  return paymentFormRef.value?.open(row)
}

/** 查看对账单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 是否为草稿 */
function isDraft(row: TmsStatementRespVO) {
  return row.status === TmsStatementStatusEnum.DRAFT
}

/** 是否可以核销：已确认、未结清、货主没有异议 */
function canSettle(row: TmsStatementRespVO) {
  return (
    !isDraft(row) &&
    row.settlementStatus !== TmsSettlementStatusEnum.ALL &&
    row.customerConfirmStatus !== TmsCustomerConfirmStatusEnum.DISPUTED
  )
}

/** 确认对账单，提交页面所见净额，防止确认到他人刚修改的金额 */
async function handleConfirm(row: TmsStatementRespVO) {
  if (row.netAmount < 0) {
    message.warning('净额为负数，不能确认。请追加后续费用冲抵，或删除草稿释放费用')
    return
  }
  try {
    await message.confirm(
      `确认「${row.partyName}」的对账单 ${row.no}，净额 ${formatFenToYuan(row.netAmount)} 元？确认后费用和调差不能修改。`
    )
  } catch {
    return
  }
  // 发起确认
  await confirmStatement({ id: row.id, expectedNetAmount: row.netAmount })
  message.success('确认成功')
  // 刷新列表
  await handleRefresh()
}

/** 反确认对账单 */
async function handleUnconfirm(row: TmsStatementRespVO) {
  try {
    await message.confirm('反确认后回到草稿，货主需要重新确认，是否继续？')
  } catch {
    return
  }
  // 发起反确认
  await unconfirmStatement({ id: row.id })
  message.success('反确认成功')
  // 刷新列表
  await handleRefresh()
}

/** 删除对账单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteStatement(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="100px"
    >
      <ElFormItem label="对账单号" prop="no">
        <ElInput
          v-model="queryParams.no"
          class="!w-240px"
          clearable
          placeholder="请输入对账单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="往来方" prop="partyId">
        <PartySelect
          v-model="queryParams.partyId"
          :party-type="queryParams.partyType"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="账单状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择账单状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_STATEMENT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="结算状态" prop="settlementStatus">
        <ElSelect
          v-model="queryParams.settlementStatus"
          class="!w-240px"
          clearable
          placeholder="请选择结算状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_SETTLEMENT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="isReceivable" label="货主确认" prop="customerConfirmStatus">
        <ElSelect
          v-model="queryParams.customerConfirmStatus"
          class="!w-240px"
          clearable
          placeholder="请选择货主确认状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_CUSTOMER_CONFIRM_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="账期" prop="period">
        <ElDatePicker
          v-model="queryParams.period"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['tms:statement:create']"
          plain
          type="primary"
          @click="handleForm(queryParams.partyType!)"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          选费出账
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeParty" @tab-change="handleTabChange">
      <ElTabPane :name="String(TmsPartyTypeEnum.CUSTOMER)" label="货主应收" />
      <ElTabPane :name="String(TmsPartyTypeEnum.CARRIER)" label="承运商应付" />
      <ElTabPane :name="String(TmsPartyTypeEnum.DRIVER)" label="司机应付" />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn label="对账单号 / 账期" min-width="200">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
          <div class="text-12px text-gray-500">{{ row.periodStart }} 至 {{ row.periodEnd }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="往来方" prop="partyName" min-width="150" />
      <ElTableColumn align="right" label="费用 / 调差(元)" width="140">
        <template #default="{ row }">
          <div>{{ formatFenToYuan(row.feeAmount) }}</div>
          <div v-if="row.adjustAmount" class="text-12px text-gray-500">
            调差 {{ formatFenToYuan(row.adjustAmount) }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="净额(元)" width="130">
        <template #default="{ row }">
          <span :class="{ 'text-[var(--el-color-danger)]': row.netAmount < 0 }">
            {{ formatFenToYuan(row.netAmount) }}
          </span>
          <div v-if="row.netAmount < 0"><ElTag type="danger">待冲抵</ElTag></div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="已核销 / 未核销(元)" width="170">
        <template #default="{ row }">
          <div>{{ formatFenToYuan(row.paidAmount) }}</div>
          <div class="text-12px text-gray-500">
            {{ formatFenToYuan(Math.max(row.netAmount - row.paidAmount, 0)) }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="账单状态" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_STATEMENT_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="结算状态" prop="settlementStatus" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_SETTLEMENT_STATUS" :value="row.settlementStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="isReceivable" align="center" label="货主确认" width="120">
        <template #default="{ row }">
          <DictTag
            :type="DICT_TYPE.TMS_CUSTOMER_CONFIRM_STATUS"
            :value="row.customerConfirmStatus"
          />
          <ElText
            v-if="row.customerConfirmStatus === TmsCustomerConfirmStatusEnum.DISPUTED"
            :title="row.disputeReason"
            class="!text-12px"
            truncated
            type="danger"
          >
            {{ row.disputeReason }}
          </ElText>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="到期日" prop="dueDate" width="110" />
      <ElTableColumn align="center" fixed="right" label="操作" width="230">
        <template #default="{ row }">
          <template v-if="isDraft(row)">
            <ElButton
              v-hasPermi="['tms:statement:confirm']"
              link
              type="primary"
              @click="handleConfirm(row)"
            >
              确认
            </ElButton>
            <ElButton
              v-hasPermi="['tms:statement:update']"
              link
              type="primary"
              @click="handleForm(row.partyType, row)"
            >
              追加费用
            </ElButton>
            <ElButton
              v-hasPermi="['tms:statement:delete']"
              link
              type="danger"
              @click="handleDelete(row.id)"
            >
              删除
            </ElButton>
          </template>
          <ElButton
            v-if="canSettle(row)"
            v-hasPermi="['tms:payment:create']"
            link
            type="success"
            @click="handlePayment(row)"
          >
            去核销
          </ElButton>
          <ElButton
            v-if="!isDraft(row) && row.paidAmount === 0"
            v-hasPermi="['tms:statement:unconfirm']"
            link
            type="danger"
            @click="handleUnconfirm(row)"
          >
            反确认
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 选费出账 -->
  <StatementForm ref="formRef" @success="handleRefresh" />
  <!-- 对账单详情与调差 -->
  <StatementDetail ref="detailRef" @change="handleRefresh" />
  <!-- 登记收付款核销 -->
  <PaymentForm ref="paymentFormRef" @success="handleRefresh" />
</template>
