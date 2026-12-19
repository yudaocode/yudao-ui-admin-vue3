<!-- 科目余额表页 -->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { FmsLedgerListReqVO, FmsLedgerSubjectBalanceRespVO } from '@/api/fms/ledger'

import { exportLedgerSubjectBalance, getLedgerSubjectBalanceList } from '@/api/fms/ledger'
import download from '@/utils/download'
import { formatDate } from '@/utils/date'
import { eachTree } from '@/utils/tree'
import { FmsLedgerSearchBar } from '@/views/fms/ledger/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { FMS_SUBJECT_BALANCE_NODE_TYPE, FMS_SUBJECT_LEVEL_MAX } from '@/utils/constants'
import { buildPeriodFilename, formatFmsEntryAmount } from '@/views/fms/utils'

defineOptions({ name: 'FmsSubjectBalance' })

const router = useRouter()
const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const exportLoading = ref(false)
const tableRef = ref<TableInstance>()
const isExpandAll = ref(false)
const list = ref<FmsLedgerSubjectBalanceRespVO[]>([])
const currentMonth = formatDate(new Date(), 'YYYY-MM')
const queryParams = reactive<FmsLedgerListReqVO>({
  accountSetId: 0,
  startMonth: currentMonth,
  endMonth: currentMonth,
  minLevel: 1,
  maxLevel: FMS_SUBJECT_LEVEL_MAX
})

watch(accountSetId, () => init())

/** 初始化科目余额表页面 */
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
    list.value = await getLedgerSubjectBalanceList(queryParams)
    // 查询结果变更后折叠全部科目，表格会沿用同一 nodeKey 的旧展开状态
    isExpandAll.value = false
    await nextTick()
    toggleRowsExpansion()
  } finally {
    loading.value = false
  }
}

/** 处理查询条件变化 */
function handleQuery(value: Omit<FmsLedgerListReqVO, 'accountSetId'>) {
  Object.assign(queryParams, value, { accountSetId: accountSetId.value })
  handleRefresh()
}

/** 按 isExpandAll 逐个切换有下级的科目，不重建表格 */
function toggleRowsExpansion() {
  eachTree(list.value, (row: FmsLedgerSubjectBalanceRespVO) => {
    if (!row.children?.length) {
      return
    }
    tableRef.value?.toggleRowExpansion(row, isExpandAll.value)
  })
}

/** 展开或折叠全部科目 */
function handleToggleExpandAll() {
  isExpandAll.value = !isExpandAll.value
  toggleRowsExpansion()
}

/** 打印前展开所有级次 */
function expandBalanceForPrint() {
  if (isExpandAll.value) {
    return
  }
  handleToggleExpandAll()
}

/** 打开科目明细账 */
function openDetail(row: FmsLedgerSubjectBalanceRespVO) {
  router.push({
    path: '/fms/ledger/detail',
    query: {
      subjectId: row.subjectId,
      startMonth: queryParams.startMonth,
      endMonth: queryParams.endMonth
    }
  })
}

/** 导出科目余额表 */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportLedgerSubjectBalance(queryParams)
    download.excel(
      data,
      buildPeriodFilename('科目余额表', queryParams.startMonth, queryParams.endMonth)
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
      permission-prefix="fms:ledger:subject-balance"
      :max-level="FMS_SUBJECT_LEVEL_MAX"
      :before-print="expandBalanceForPrint"
      print-target="fms-subject-balance-table"
      print-title="科目余额表"
      :start-month="queryParams.startMonth"
      @export="handleExport"
      @search="handleQuery"
    >
      <template #actions>
        <el-button type="danger" plain @click="handleToggleExpandAll">
          <Icon icon="ep:sort" class="mr-5px" /> 展开/折叠
        </el-button>
      </template>
    </FmsLedgerSearchBar>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      id="fms-subject-balance-table"
      ref="tableRef"
      v-loading="loading"
      :data="list"
      :default-expand-all="isExpandAll"
      :tree-props="{ children: 'children' }"
      row-key="nodeKey"
      border
      stripe
      height="calc(100vh - 245px)"
    >
      <el-table-column label="科目编码" prop="subjectCode" min-width="125">
        <template #default="scope">
          <el-button
            v-if="scope.row.nodeType === FMS_SUBJECT_BALANCE_NODE_TYPE.SUBJECT"
            link
            type="primary"
            @click="openDetail(scope.row)"
          >
            {{ scope.row.subjectCode }}
          </el-button>
          <span v-else>{{ scope.row.subjectCode }}</span>
        </template>
      </el-table-column>
      <el-table-column label="科目名称" prop="subjectName" min-width="150" />
      <el-table-column align="center" label="期初余额">
        <el-table-column align="right" label="借方" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.openingDebitAmount) }}
          </template>
        </el-table-column>
        <el-table-column align="right" label="贷方" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.openingCreditAmount) }}
          </template>
        </el-table-column>
      </el-table-column>
      <el-table-column align="center" label="本期发生额">
        <el-table-column align="right" label="借方" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.periodDebitAmount) }}
          </template>
        </el-table-column>
        <el-table-column align="right" label="贷方" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.periodCreditAmount) }}
          </template>
        </el-table-column>
      </el-table-column>
      <el-table-column align="center" label="本年累计发生额">
        <el-table-column align="right" label="借方" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.yearDebitAmount) }}
          </template>
        </el-table-column>
        <el-table-column align="right" label="贷方" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.yearCreditAmount) }}
          </template>
        </el-table-column>
      </el-table-column>
      <el-table-column align="center" label="期末余额">
        <el-table-column align="right" label="借方" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.endingDebitAmount) }}
          </template>
        </el-table-column>
        <el-table-column align="right" label="贷方" width="125">
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.endingCreditAmount) }}
          </template>
        </el-table-column>
      </el-table-column>
    </el-table>
  </ContentWrap>
</template>
