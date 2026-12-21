<!-- 核算项目余额表页 -->
<script lang="ts" setup>
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'
import type { FmsLedgerAuxiliaryBalanceRespVO, FmsLedgerAuxiliaryListReqVO } from '@/api/fms/ledger'

import { exportLedgerAuxiliaryBalance, getLedgerAuxiliaryBalanceList } from '@/api/fms/ledger'
import download from '@/utils/download'
import { formatDate } from '@/utils/date'
import {
  FmsAuxiliaryItemSelect,
  FmsAuxiliaryTypeSelect
} from '@/views/fms/config/auxiliary/components'
import { FmsSubjectSelect } from '@/views/fms/config/subject/components'
import { FmsLedgerMonthRangePicker, FmsLedgerPrintButton } from '@/views/fms/ledger/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { buildPeriodFilename, formatFmsEntryAmount } from '@/views/fms/utils'

defineOptions({ name: 'FmsAuxiliaryBalance' })

const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const exportLoading = ref(false)
const list = ref<FmsLedgerAuxiliaryBalanceRespVO[]>([])
const types = ref<FmsAuxiliaryTypeRespVO[]>([]) // 辅助核算类别列表
const currentMonth = formatDate(new Date(), 'YYYY-MM')
const monthRange = ref<string[]>([currentMonth, currentMonth]) // 会计期间范围
const queryParams = reactive<FmsLedgerAuxiliaryListReqVO>({
  accountSetId: 0,
  startMonth: currentMonth,
  endMonth: currentMonth,
  auxiliaryTypeId: 0
})

watch(accountSetId, () => init())

/** 初始化核算项目余额表页面 */
async function init() {
  if (!accountSetId.value) {
    list.value = []
    return
  }
  queryParams.accountSetId = accountSetId.value
  const accountingMonth = await fmsStore.loadCurrentMonth()
  if (accountingMonth) {
    monthRange.value = [accountingMonth, accountingMonth]
    queryParams.startMonth = accountingMonth
    queryParams.endMonth = accountingMonth
  }
  if (queryParams.auxiliaryTypeId) {
    await handleRefresh()
  }
}

/** 处理辅助核算类别列表加载完成 */
function handleTypeLoaded(typeList: FmsAuxiliaryTypeRespVO[]) {
  types.value = typeList
  if (!types.value.some((type) => type.id === queryParams.auxiliaryTypeId)) {
    queryParams.auxiliaryTypeId = types.value[0]?.id || 0
    queryParams.auxiliaryItemId = undefined
  }
  handleRefresh()
}

/** 查询核算项目余额表 */
async function handleRefresh() {
  if (!accountSetId.value || !queryParams.auxiliaryTypeId || monthRange.value.length !== 2) {
    return
  }
  Object.assign(queryParams, {
    accountSetId: accountSetId.value,
    startMonth: monthRange.value[0],
    endMonth: monthRange.value[1]
  })
  loading.value = true
  try {
    list.value = await getLedgerAuxiliaryBalanceList(queryParams)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  handleRefresh()
}

/** 处理辅助类别变化 */
async function handleTypeChange() {
  queryParams.auxiliaryItemId = undefined
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  const accountingMonth = await fmsStore.loadCurrentMonth()
  monthRange.value = [accountingMonth || currentMonth, accountingMonth || currentMonth]
  queryParams.auxiliaryTypeId = types.value[0]?.id || 0
  queryParams.auxiliaryItemId = undefined
  queryParams.subjectId = undefined
  await handleRefresh()
}

/** 导出核算项目余额表 */
async function handleExport() {
  if (!queryParams.auxiliaryTypeId) {
    return
  }
  exportLoading.value = true
  try {
    const data = await exportLedgerAuxiliaryBalance(queryParams)
    download.excel(
      data,
      buildPeriodFilename('核算项目余额表', queryParams.startMonth, queryParams.endMonth)
    )
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(init)
</script>

<template>
  <doc-alert title="【账簿】账簿管理" url="https://doc.iocoder.cn/fms/ledger/" />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm class="-mb-15px" :inline="true" label-width="68px">
      <ElFormItem label="会计期间">
        <FmsLedgerMonthRangePicker v-model="monthRange" />
      </ElFormItem>
      <ElFormItem label="辅助类">
        <FmsAuxiliaryTypeSelect
          v-model="queryParams.auxiliaryTypeId"
          class="!w-240px"
          :clearable="false"
          @change="handleTypeChange"
          @loaded="handleTypeLoaded"
        />
      </ElFormItem>
      <ElFormItem label="辅助项目">
        <FmsAuxiliaryItemSelect
          v-model="queryParams.auxiliaryItemId"
          :auxiliary-type-id="queryParams.auxiliaryTypeId"
          clearable
          placeholder="全部辅助项目"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="科目">
        <FmsSubjectSelect
          v-model="queryParams.subjectId"
          clearable
          placeholder="全部科目"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <FmsLedgerPrintButton
          :end-month="monthRange[1]"
          permission-prefix="fms:ledger:subject-balance"
          :start-month="monthRange[0]"
          target="fms-auxiliary-balance-table"
          title="核算项目余额表"
        />
        <ElButton
          v-hasPermi="['fms:ledger:subject-balance:export']"
          :loading="exportLoading"
          class="!ml-12px"
          type="success"
          plain
          @click="handleExport"
        >
          <Icon icon="ep:download" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      id="fms-auxiliary-balance-table"
      v-loading="loading"
      :data="list"
      border
      stripe
      height="calc(100vh - 245px)"
    >
      <ElTableColumn align="center" label="编码" min-width="120" prop="code" fixed="left" />
      <ElTableColumn label="项目名称" min-width="180" prop="name" fixed="left" />
      <ElTableColumn align="center" label="期初余额">
        <ElTableColumn align="right" label="借方" min-width="130">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.openingDebitAmount) }}
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="贷方" min-width="130">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.openingCreditAmount) }}
          </template>
        </ElTableColumn>
      </ElTableColumn>
      <ElTableColumn align="center" label="本期发生额">
        <ElTableColumn align="right" label="借方" min-width="130">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.periodDebitAmount) }}
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="贷方" min-width="130">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.periodCreditAmount) }}
          </template>
        </ElTableColumn>
      </ElTableColumn>
      <ElTableColumn align="center" label="本年累计发生额">
        <ElTableColumn align="right" label="借方" min-width="130">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.yearDebitAmount) }}
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="贷方" min-width="130">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.yearCreditAmount) }}
          </template>
        </ElTableColumn>
      </ElTableColumn>
      <ElTableColumn align="center" label="期末余额">
        <ElTableColumn align="right" label="借方" min-width="130">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.endingDebitAmount) }}
          </template>
        </ElTableColumn>
        <ElTableColumn align="right" label="贷方" min-width="130">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.endingCreditAmount) }}
          </template>
        </ElTableColumn>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>
</template>
