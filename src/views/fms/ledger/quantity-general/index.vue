<!-- 数量金额总账页 -->
<script lang="ts" setup>
import type { FmsLedgerListReqVO, FmsLedgerQuantityGeneralRespVO } from '@/api/fms/ledger'

import { exportLedgerQuantityGeneral, getLedgerQuantityGeneralList } from '@/api/fms/ledger'
import download from '@/utils/download'
import { formatDate } from '@/utils/date'
import { treeToList } from '@/utils/tree'
import { FmsLedgerSearchBar } from '@/views/fms/ledger/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { FMS_SUBJECT_LEVEL_MAX, FMS_SUBJECT_LEVEL_MIN } from '@/utils/constants'
import {
  buildPeriodFilename,
  formatFmsAmount,
  formatFmsEntryAmount,
  formatFmsEntryQuantity,
  formatFmsQuantity,
  formatFmsUnitPrice
} from '@/views/fms/utils'

defineOptions({ name: 'FmsQuantityGeneralLedger' })

const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const exportLoading = ref(false)
const list = ref<FmsLedgerQuantityGeneralRespVO[]>([])
const currentMonth = formatDate(new Date(), 'YYYY-MM')
const queryParams = reactive<FmsLedgerListReqVO>({
  accountSetId: 0,
  startMonth: currentMonth,
  endMonth: currentMonth,
  minLevel: FMS_SUBJECT_LEVEL_MIN,
  maxLevel: FMS_SUBJECT_LEVEL_MAX
})

watch(accountSetId, () => init())

/** 初始化数量金额总账页面 */
async function init() {
  if (!accountSetId.value) {
    list.value = []
    return
  }
  queryParams.accountSetId = accountSetId.value
  const accountingMonth = await fmsStore.loadCurrentMonth()
  if (accountingMonth) {
    queryParams.startMonth = accountingMonth
    queryParams.endMonth = accountingMonth
  }
  await handleRefresh()
}

/** 查询数量金额总账 */
async function handleRefresh() {
  if (!accountSetId.value) {
    return
  }
  loading.value = true
  try {
    list.value = treeToList<FmsLedgerQuantityGeneralRespVO[]>(
      await getLedgerQuantityGeneralList(queryParams)
    )
  } finally {
    loading.value = false
  }
}

/** 处理查询条件变化 */
function handleQuery(value: Omit<FmsLedgerListReqVO, 'accountSetId'>) {
  Object.assign(queryParams, value, { accountSetId: accountSetId.value })
  handleRefresh()
}

/** 获得期初余额金额 */
function getOpeningAmount(row: FmsLedgerQuantityGeneralRespVO) {
  return row.openingDebitAmount || row.openingCreditAmount
}

/** 获得期末余额金额 */
function getEndingAmount(row: FmsLedgerQuantityGeneralRespVO) {
  return row.endingDebitAmount || row.endingCreditAmount
}

/** 导出数量金额总账 */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportLedgerQuantityGeneral(queryParams)
    download.excel(
      data,
      buildPeriodFilename('数量金额总账', queryParams.startMonth, queryParams.endMonth)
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
    <FmsLedgerSearchBar
      :end-month="queryParams.endMonth"
      :export-loading="exportLoading"
      permission-prefix="fms:ledger:general"
      :max-level="FMS_SUBJECT_LEVEL_MAX"
      print-target="fms-quantity-general-ledger-table"
      print-title="数量金额总账"
      :start-month="queryParams.startMonth"
      @export="handleExport"
      @search="handleQuery"
    />
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      id="fms-quantity-general-ledger-table"
      v-loading="loading"
      :data="list"
      border
      stripe
      height="calc(100vh - 245px)"
    >
      <el-table-column align="center" label="科目编码" prop="subjectCode" width="125" />
      <el-table-column label="科目名称" min-width="150" prop="subjectName" />
      <el-table-column align="center" label="单位" prop="quantityUnit" width="80" />
      <el-table-column align="center" label="期初余额">
        <el-table-column align="center" label="方向" prop="openingBalanceDirection" width="70" />
        <el-table-column align="right" label="数量" width="105">
          <template #default="scope">{{ formatFmsQuantity(scope.row.openingQuantity) }}</template>
        </el-table-column>
        <el-table-column align="right" label="单价" width="110">
          <template #default="scope">{{ formatFmsUnitPrice(scope.row.openingUnitPrice) }}</template>
        </el-table-column>
        <el-table-column align="right" label="金额" width="125">
          <template #default="scope">{{ formatFmsAmount(getOpeningAmount(scope.row)) }}</template>
        </el-table-column>
      </el-table-column>
      <el-table-column align="center" label="本期借方">
        <el-table-column align="right" label="数量" width="105">
          <template #default="scope">
            {{ formatFmsEntryQuantity(scope.row.periodDebitQuantity) }}
          </template>
        </el-table-column>
        <el-table-column align="right" label="金额" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.periodDebitAmount) }}
          </template>
        </el-table-column>
      </el-table-column>
      <el-table-column align="center" label="本期贷方">
        <el-table-column align="right" label="数量" width="105">
          <template #default="scope">
            {{ formatFmsEntryQuantity(scope.row.periodCreditQuantity) }}
          </template>
        </el-table-column>
        <el-table-column align="right" label="金额" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.periodCreditAmount) }}
          </template>
        </el-table-column>
      </el-table-column>
      <el-table-column align="center" label="本年累计借方">
        <el-table-column align="right" label="数量" width="105">
          <template #default="scope">
            {{ formatFmsEntryQuantity(scope.row.yearDebitQuantity) }}
          </template>
        </el-table-column>
        <el-table-column align="right" label="金额" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.yearDebitAmount) }}
          </template>
        </el-table-column>
      </el-table-column>
      <el-table-column align="center" label="本年累计贷方">
        <el-table-column align="right" label="数量" width="105">
          <template #default="scope">
            {{ formatFmsEntryQuantity(scope.row.yearCreditQuantity) }}
          </template>
        </el-table-column>
        <el-table-column align="right" label="金额" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.yearCreditAmount) }}
          </template>
        </el-table-column>
      </el-table-column>
      <el-table-column align="center" label="期末余额">
        <el-table-column align="center" label="方向" prop="endingBalanceDirection" width="70" />
        <el-table-column align="right" label="数量" width="105">
          <template #default="scope">{{ formatFmsQuantity(scope.row.endingQuantity) }}</template>
        </el-table-column>
        <el-table-column align="right" label="单价" width="110">
          <template #default="scope">{{ formatFmsUnitPrice(scope.row.endingUnitPrice) }}</template>
        </el-table-column>
        <el-table-column align="right" label="金额" width="125">
          <template #default="scope">{{ formatFmsAmount(getEndingAmount(scope.row)) }}</template>
        </el-table-column>
      </el-table-column>
    </el-table>
  </ContentWrap>
</template>
