<!-- TMS 费用与毛利列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsFeePageReqVO, TmsFeeRespVO, TmsFeeSummaryRespVO } from '@/api/tms/finance/fee'

import { deleteFee, exportFee, getFeePage, getFeeSummary } from '@/api/tms/finance/fee'
import {
  DICT_TYPE,
  TmsFeeBilledOptions,
  TmsFeeDirectionEnum,
  TmsFeeSourceTypeEnum,
  TmsPartyTypeEnum
} from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatFenToYuan } from '@/utils/number'
import { checkPermi } from '@/utils/permission'
import { ExceptionDetail } from '@/views/tms/transit/exception/components'

import { PartySelect } from '../components'
import { FeeForm } from './components'
import FeeDetail from './modules/detail.vue'
import ProfitPanel from './modules/profit-panel.vue'

defineOptions({ name: 'TmsFee' })

const message = useMessage()

const loading = ref(true)
const list = ref<TmsFeeRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsFeePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  direction: TmsFeeDirectionEnum.RECEIVABLE,
  orderNo: undefined,
  tripNo: undefined,
  partyType: TmsPartyTypeEnum.CUSTOMER,
  partyId: undefined,
  feeType: undefined,
  sourceType: undefined,
  billed: undefined,
  occurTime: undefined
})
const queryFormRef = ref<FormInstance>()
const activeTab = ref('receivable')
const profitVisible = checkPermi(['tms:fee:profit']) // 是否可见毛利
const isPayable = computed(() => queryParams.direction === TmsFeeDirectionEnum.PAYABLE)
const summary = ref<TmsFeeSummaryRespVO>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof FeeForm>>()
const detailRef = ref<InstanceType<typeof FeeDetail>>()
const exceptionDetailRef = ref<InstanceType<typeof ExceptionDetail>>()

/** 刷新列表和合计 */
async function handleRefresh() {
  loading.value = true
  try {
    const [data, summaryData] = await Promise.all([
      getFeePage(queryParams),
      getFeeSummary(queryParams)
    ])
    list.value = data.list
    total.value = data.total
    summary.value = summaryData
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
  queryParams.partyType = isPayable.value ? undefined : TmsPartyTypeEnum.CUSTOMER
  handleQuery()
}

/** 切换应收、应付、毛利页签 */
function handleTabChange() {
  if (activeTab.value === 'profit') {
    return
  }
  const receivable = activeTab.value === 'receivable'
  queryParams.direction = receivable ? TmsFeeDirectionEnum.RECEIVABLE : TmsFeeDirectionEnum.PAYABLE
  queryParams.partyType = receivable ? TmsPartyTypeEnum.CUSTOMER : undefined
  queryParams.partyId = undefined
  handleQuery()
}

/** 新增或编辑费用 */
function handleForm(direction: number, id?: number) {
  return formRef.value?.open(direction, id)
}

/** 查看费用详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 查看来源异常 */
function handleExceptionDetail(id: number) {
  exceptionDetailRef.value?.open(id)
}

/** 是否为车次共享应付 */
function isShared(row: TmsFeeRespVO) {
  return row.direction === TmsFeeDirectionEnum.PAYABLE && !row.orderId
}

/** 是否可以修改：人工录入或派车单产生，并且未入账 */
function canEdit(row: TmsFeeRespVO) {
  return (
    !row.statementId &&
    (row.sourceType === TmsFeeSourceTypeEnum.MANUAL || row.sourceType === TmsFeeSourceTypeEnum.TRIP)
  )
}

/** 删除费用 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteFee(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出费用 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportFee(queryParams)
    download.excel(data, '费用.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <ElTabs v-model="activeTab" class="-mb-15px" @tab-change="handleTabChange">
      <ElTabPane label="应收费用" name="receivable" />
      <ElTabPane label="应付费用" name="payable" />
      <ElTabPane v-if="profitVisible" label="毛利分析" name="profit" />
    </ElTabs>
  </ContentWrap>

  <!-- 毛利分析 -->
  <ProfitPanel v-if="activeTab === 'profit'" />
  <template v-else>
    <!-- 搜索 -->
    <ContentWrap>
      <ElForm
        ref="queryFormRef"
        :inline="true"
        :model="queryParams"
        class="-mb-15px"
        label-width="90px"
      >
        <ElFormItem label="订单号" prop="orderNo">
          <ElInput
            v-model="queryParams.orderNo"
            class="!w-240px"
            clearable
            placeholder="请输入订单号"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem label="派车单号" prop="tripNo">
          <ElInput
            v-model="queryParams.tripNo"
            class="!w-240px"
            clearable
            placeholder="请输入派车单号"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem v-if="isPayable" label="往来方类型" prop="partyType">
          <ElSelect
            v-model="queryParams.partyType"
            class="!w-240px"
            clearable
            placeholder="请选择往来方类型"
            @change="queryParams.partyId = undefined"
          >
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.TMS_PARTY_TYPE).filter(
                (item) => item.value !== TmsPartyTypeEnum.CUSTOMER
              )"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="isPayable ? '往来方' : '货主'" prop="partyId">
          <PartySelect
            v-model="queryParams.partyId"
            :party-type="queryParams.partyType"
            class="!w-240px"
          />
        </ElFormItem>
        <ElFormItem label="费用类型" prop="feeType">
          <ElSelect
            v-model="queryParams.feeType"
            class="!w-240px"
            clearable
            placeholder="请选择费用类型"
          >
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.TMS_FEE_TYPE)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="费用来源" prop="sourceType">
          <ElSelect
            v-model="queryParams.sourceType"
            class="!w-240px"
            clearable
            placeholder="请选择费用来源"
          >
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.TMS_FEE_SOURCE_TYPE)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="入账状态" prop="billed">
          <ElSelect
            v-model="queryParams.billed"
            class="!w-240px"
            clearable
            placeholder="请选择入账状态"
          >
            <ElOption
              v-for="item in TmsFeeBilledOptions"
              :key="String(item.value)"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="发生时间" prop="occurTime">
          <ElDatePicker
            v-model="queryParams.occurTime"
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
          <ElButton
            v-hasPermi="['tms:fee:create']"
            plain
            type="primary"
            @click="handleForm(queryParams.direction!)"
          >
            <Icon class="mr-5px" icon="ep:plus" />
            记增补/扣款
          </ElButton>
          <ElButton
            v-hasPermi="['tms:fee:export']"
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
      <div v-if="summary" class="mb-12px flex gap-24px text-14px">
        <span>共 {{ summary.count }} 笔</span>
        <span>正向合计 {{ formatFenToYuan(summary.positiveAmount) }} 元</span>
        <span class="text-[var(--el-color-danger)]">
          扣款合计 {{ formatFenToYuan(summary.deductAmount) }} 元
        </span>
        <span class="font-bold">净额 {{ formatFenToYuan(summary.netAmount) }} 元</span>
      </div>
      <ElTable v-loading="loading" :data="list" :stripe="true">
        <ElTableColumn label="订单 / 派车单" min-width="190">
          <template #default="{ row }">
            <ElButton link type="primary" @click="handleDetail(row.id)">
              {{ row.orderNo || row.tripNo }}
            </ElButton>
            <div v-if="row.orderNo && row.tripNo" class="text-12px text-gray-500">
              {{ row.tripNo }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="归属" width="100">
          <template #default="{ row }">
            <ElTag :type="isShared(row) ? 'warning' : 'primary'">
              {{ isShared(row) ? '车次共享' : '订单直属' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="往来方" min-width="150">
          <template #default="{ row }">
            <div>{{ row.partyName || '无往来方' }}</div>
            <DictTag v-if="isPayable" :type="DICT_TYPE.TMS_PARTY_TYPE" :value="row.partyType" />
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="费用类型" prop="feeType" width="100">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.TMS_FEE_TYPE" :value="row.feeType" />
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="来源" prop="sourceType" width="120">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.TMS_FEE_SOURCE_TYPE" :value="row.sourceType" />
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="金额(元)" width="130">
          <template #default="{ row }">
            <span :class="{ 'text-[var(--el-color-danger)]': row.amount < 0 }">
              {{ formatFenToYuan(row.amount) }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="入账" width="170">
          <template #default="{ row }">
            <span v-if="row.statementNo">{{ row.statementNo }}</span>
            <span v-else class="text-gray-500">
              {{ row.needReceiptStatus ? '未入账，需回单核收' : '未入账' }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="发生时间" prop="occurTime" width="170">
          <template #default="{ row }">
            {{ formatDateTime(row.occurTime) }}
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="备注" prop="remark" min-width="160" />
        <ElTableColumn align="center" fixed="right" label="操作" width="170">
          <template #default="{ row }">
            <ElButton
              v-if="canEdit(row)"
              v-hasPermi="['tms:fee:update']"
              link
              type="primary"
              @click="handleForm(row.direction, row.id)"
            >
              编辑
            </ElButton>
            <ElButton
              v-if="canEdit(row)"
              v-hasPermi="['tms:fee:delete']"
              link
              type="danger"
              @click="handleDelete(row.id)"
            >
              删除
            </ElButton>
            <ElButton
              v-if="row.sourceType === TmsFeeSourceTypeEnum.EXCEPTION"
              v-hasPermi="['tms:exception:query']"
              link
              type="primary"
              @click="handleExceptionDetail(row.sourceId)"
            >
              异常单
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
  </template>

  <!-- 增补、扣款表单 -->
  <FeeForm ref="formRef" @success="handleRefresh" />
  <!-- 费用详情 -->
  <FeeDetail ref="detailRef" />
  <!-- 异常详情 -->
  <ExceptionDetail ref="exceptionDetailRef" />
</template>
