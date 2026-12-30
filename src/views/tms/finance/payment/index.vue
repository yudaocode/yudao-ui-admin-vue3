<!-- TMS 收付款核销列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsPaymentPageReqVO, TmsPaymentRespVO } from '@/api/tms/finance/payment'

import { exportPayment, getPaymentPage } from '@/api/tms/finance/payment'
import {
  DICT_TYPE,
  TmsFeeDirectionEnum,
  TmsPartyTypeEnum,
  TmsPaymentStatusEnum
} from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatFenToYuan } from '@/utils/number'

import { PartySelect } from '../components'
import PaymentDetail from './modules/detail.vue'
import { PaymentForm } from './components'
import PaymentVoidForm from './modules/void-form.vue'

defineOptions({ name: 'TmsPayment' })

const message = useMessage()

const loading = ref(true)
const list = ref<TmsPaymentRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsPaymentPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  direction: TmsFeeDirectionEnum.RECEIVABLE,
  partyType: TmsPartyTypeEnum.CUSTOMER,
  no: undefined,
  partyId: undefined,
  bankFlowNo: undefined,
  statementNo: undefined,
  status: undefined,
  paymentTime: undefined
})
const queryFormRef = ref<FormInstance>()
const activeParty = ref(String(TmsPartyTypeEnum.CUSTOMER))
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof PaymentForm>>()
const detailRef = ref<InstanceType<typeof PaymentDetail>>()
const voidFormRef = ref<InstanceType<typeof PaymentVoidForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPaymentPage(queryParams)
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

/** 切换往来方页签：货主为收款，承运商和司机为付款 */
function handleTabChange() {
  queryParams.partyType = Number(activeParty.value)
  queryParams.direction =
    queryParams.partyType === TmsPartyTypeEnum.CUSTOMER
      ? TmsFeeDirectionEnum.RECEIVABLE
      : TmsFeeDirectionEnum.PAYABLE
  queryParams.partyId = undefined
  handleQuery()
}

/** 新增收付款单 */
function handleForm() {
  return formRef.value?.open({ partyType: queryParams.partyType! })
}

/** 作废收付款单 */
function handleVoid(id: number) {
  return voidFormRef.value?.open(id)
}

/** 查看收付款单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 是否已作废 */
function isVoided(row: TmsPaymentRespVO) {
  return row.status === TmsPaymentStatusEnum.VOIDED
}

/** 导出收付款单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportPayment(queryParams)
    download.excel(data, '收付款单.xls')
  } finally {
    exportLoading.value = false
  }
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
      <ElFormItem label="收付款单号" prop="no">
        <ElInput
          v-model="queryParams.no"
          class="!w-240px"
          clearable
          placeholder="请输入收付款单号"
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
      <ElFormItem label="银行流水号" prop="bankFlowNo">
        <ElInput
          v-model="queryParams.bankFlowNo"
          class="!w-240px"
          clearable
          placeholder="请输入银行流水号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="对账单号" prop="statementNo">
        <ElInput
          v-model="queryParams.statementNo"
          class="!w-240px"
          clearable
          placeholder="请输入对账单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="请选择状态">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_PAYMENT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="收付时间" prop="paymentTime">
        <ElDatePicker
          v-model="queryParams.paymentTime"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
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
        <ElButton v-hasPermi="['tms:payment:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          登记核销
        </ElButton>
        <ElButton
          v-hasPermi="['tms:payment:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeParty" @tab-change="handleTabChange">
      <ElTabPane :name="String(TmsPartyTypeEnum.CUSTOMER)" label="货主收款" />
      <ElTabPane :name="String(TmsPartyTypeEnum.CARRIER)" label="承运商付款" />
      <ElTabPane :name="String(TmsPartyTypeEnum.DRIVER)" label="司机付款" />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn label="收付款单号 / 流水号" min-width="200">
        <template #default="{ row }">
          <ElButton
            :class="{ 'line-through': isVoided(row) }"
            link
            type="primary"
            @click="handleDetail(row.id)"
          >
            {{ row.no }}
          </ElButton>
          <div class="text-12px text-gray-500">{{ row.bankFlowNo || '无流水号' }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="往来方" prop="partyName" min-width="150" />
      <ElTableColumn align="center" label="方式 / 时间" width="180">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_PAYMENT_METHOD" :value="row.paymentMethod" />
          <div class="text-12px text-gray-500">{{ formatDateTime(row.paymentTime) }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="金额(元)" prop="amount" width="130">
        <template #default="{ row }">
          {{ formatFenToYuan(row.amount) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="核销对账单" width="120">
        <template #default="{ row }">
          <ElTooltip placement="top">
            <template #content>
              <div v-for="item in row.items || []" :key="item.id">
                {{ item.statementNo || '对账单已删除' }}：{{ formatFenToYuan(item.amount) }} 元
              </div>
            </template>
            <ElTag type="info">{{ row.items?.length || 0 }} 张</ElTag>
          </ElTooltip>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="水单" width="80">
        <template #default="{ row }">{{ row.voucherUrls?.length || 0 }} 张</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_PAYMENT_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="录入人" prop="creatorName" width="100" />
      <ElTableColumn align="center" fixed="right" label="操作" width="90">
        <template #default="{ row }">
          <ElButton
            v-if="!isVoided(row)"
            v-hasPermi="['tms:payment:void']"
            link
            type="danger"
            @click="handleVoid(row.id)"
          >
            作废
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

  <!-- 登记核销 -->
  <PaymentForm ref="formRef" @success="handleRefresh" />
  <!-- 收付款详情 -->
  <PaymentDetail ref="detailRef" />
  <!-- 整单作废 -->
  <PaymentVoidForm ref="voidFormRef" @success="handleRefresh" />
</template>
