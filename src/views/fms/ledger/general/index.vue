<!-- 总账页 -->
<script lang="ts" setup>
import type { FmsLedgerGeneralRespVO, FmsLedgerListReqVO } from '@/api/fms/ledger'

import { exportLedgerGeneral, getLedgerGeneralList } from '@/api/fms/ledger'
import download from '@/utils/download'
import { formatDate } from '@/utils/date'
import { FmsLedgerSearchBar } from '@/views/fms/ledger/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { buildPeriodFilename, formatFmsAmount, formatFmsEntryAmount } from '@/views/fms/utils'

defineOptions({ name: 'FmsGeneralLedger' })

const router = useRouter()
const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const exportLoading = ref(false)
const list = ref<FmsLedgerGeneralRespVO[]>([])
const currentMonth = formatDate(new Date(), 'YYYY-MM')
const queryParams = reactive<FmsLedgerListReqVO>({
  accountSetId: 0,
  startMonth: currentMonth,
  endMonth: currentMonth,
  minLevel: 1,
  maxLevel: 1
})

watch(accountSetId, () => init())

/** 初始化总账页面 */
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

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value) {
    return
  }
  loading.value = true
  try {
    list.value = await getLedgerGeneralList(queryParams)
  } finally {
    loading.value = false
  }
}

/** 处理查询条件变化 */
function handleQuery(value: Omit<FmsLedgerListReqVO, 'accountSetId'>) {
  Object.assign(queryParams, value, { accountSetId: accountSetId.value })
  handleRefresh()
}

/** 打开科目明细账 */
function openDetail(row: FmsLedgerGeneralRespVO) {
  router.push({
    path: '/fms/ledger/detail',
    query: {
      subjectId: row.subjectId,
      startMonth: queryParams.startMonth,
      endMonth: queryParams.endMonth
    }
  })
}

/** 合并相同科目的编码和名称列 */
function spanSubjectColumns({ rowIndex, columnIndex }: { rowIndex: number; columnIndex: number }) {
  if (columnIndex > 1) {
    return [1, 1]
  }
  const subjectId = list.value[rowIndex]?.subjectId
  if (rowIndex > 0 && list.value[rowIndex - 1]?.subjectId === subjectId) {
    return [0, 0]
  }
  let rowspan = 1
  while (list.value[rowIndex + rowspan]?.subjectId === subjectId) {
    rowspan++
  }
  return [rowspan, 1]
}

/** 导出总账 */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportLedgerGeneral(queryParams)
    download.excel(data, buildPeriodFilename('总账', queryParams.startMonth, queryParams.endMonth))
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
      print-target="fms-general-ledger-table"
      print-title="总账"
      :start-month="queryParams.startMonth"
      @export="handleExport"
      @search="handleQuery"
    />
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      id="fms-general-ledger-table"
      v-loading="loading"
      :data="list"
      :row-class-name="() => 'font-500'"
      :span-method="spanSubjectColumns"
      border
      stripe
      height="calc(100vh - 245px)"
    >
      <el-table-column align="center" label="科目编码" prop="subjectCode" width="125">
        <template #default="scope">
          <el-button link type="primary" @click="openDetail(scope.row)">
            {{ scope.row.subjectCode }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="科目名称" prop="subjectName" min-width="160" />
      <el-table-column align="center" label="期间" prop="period" width="100" />
      <el-table-column label="摘要" prop="digest" min-width="130" />
      <el-table-column align="right" label="借方" width="140">
        <template #default="scope">{{ formatFmsEntryAmount(scope.row.debitAmount) }}</template>
      </el-table-column>
      <el-table-column align="right" label="贷方" width="140">
        <template #default="scope">{{ formatFmsEntryAmount(scope.row.creditAmount) }}</template>
      </el-table-column>
      <el-table-column align="center" label="方向" prop="balanceDirection" width="80" />
      <el-table-column align="right" label="余额" width="150">
        <template #default="scope">{{ formatFmsAmount(scope.row.balance) }}</template>
      </el-table-column>
    </el-table>
  </ContentWrap>
</template>
