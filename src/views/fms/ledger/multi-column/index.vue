<!-- 多栏账页 -->
<script lang="ts" setup>
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type {
  FmsLedgerDetailRespVO,
  FmsLedgerListReqVO,
  FmsLedgerMultiColumnRespVO
} from '@/api/fms/ledger'

import { getSimpleSubjectList } from '@/api/fms/config/subject'
import { exportLedgerMultiColumn, getLedgerMultiColumn } from '@/api/fms/ledger'
import download from '@/utils/download'
import { formatDate } from '@/utils/date'
import { handleTree, treeToList } from '@/utils/tree'
import { FmsLedgerSearchBar } from '@/views/fms/ledger/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { buildPeriodFilename, formatFmsAmount, formatFmsEntryAmount } from '@/views/fms/utils'

defineOptions({ name: 'FmsMultiColumnLedger' })

const router = useRouter()
const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const exportLoading = ref(false)
const subjects = ref<FmsSubjectRespVO[]>([]) // 会计科目树
const multiColumnSubjects = computed(() => filterParentSubjects(subjects.value)) // 含下级科目的科目树
const result = reactive<FmsLedgerMultiColumnRespVO>({ columns: [], rows: [] }) // 多栏账查询结果
const debitColumns = computed(() =>
  result.columns.filter((column) => column.balanceDirection === 1)
)
const creditColumns = computed(() =>
  result.columns.filter((column) => column.balanceDirection === 2)
)
const currentMonth = formatDate(new Date(), 'YYYY-MM')
const queryParams = reactive<FmsLedgerListReqVO>({
  accountSetId: 0,
  startMonth: currentMonth,
  endMonth: currentMonth
})

watch(accountSetId, () => init())

/** 初始化多栏账页面 */
async function init() {
  if (!accountSetId.value) {
    subjects.value = []
    result.columns = []
    result.rows = []
    return
  }
  queryParams.accountSetId = accountSetId.value
  const [subjectList, accountingMonth] = await Promise.all([
    getSimpleSubjectList({ accountSetId: accountSetId.value }),
    fmsStore.loadCurrentMonth()
  ])
  subjects.value = handleTree(subjectList)
  if (accountingMonth) {
    queryParams.startMonth = accountingMonth
    queryParams.endMonth = accountingMonth
  }
  queryParams.subjectId = treeToList<FmsSubjectRespVO[]>(multiColumnSubjects.value)[0]?.id
  await handleRefresh()
}

/** 查询多栏账 */
async function handleRefresh() {
  // 未选科目时清空上一次的查询结果
  if (!accountSetId.value || !queryParams.subjectId) {
    result.columns = []
    result.rows = []
    return
  }
  loading.value = true
  try {
    Object.assign(result, await getLedgerMultiColumn(queryParams))
  } finally {
    loading.value = false
  }
}

/** 处理查询条件变化 */
function handleQuery(value: Omit<FmsLedgerListReqVO, 'accountSetId'>) {
  Object.assign(queryParams, value, { accountSetId: accountSetId.value })
  handleRefresh()
}

/** 过滤出含下级科目的科目树 */
function filterParentSubjects(items: FmsSubjectRespVO[]): FmsSubjectRespVO[] {
  return items.flatMap((item) =>
    item.children?.length ? [{ ...item, children: filterParentSubjects(item.children) }] : []
  )
}

/** 获得汇总行样式类名 */
function getRowClassName({ row }: { row: FmsLedgerDetailRespVO }) {
  return row.rowType === 2 ? '' : '[--el-table-tr-bg-color:var(--el-fill-color-light)] font-600'
}

/** 打开凭证详情 */
function openVoucher(row: FmsLedgerDetailRespVO) {
  router.push({ path: '/fms/voucher/create', query: { id: row.voucherId } })
}

/** 导出多栏账 */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportLedgerMultiColumn(queryParams)
    download.excel(
      data,
      buildPeriodFilename('多栏账', queryParams.startMonth, queryParams.endMonth)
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
      permission-prefix="fms:ledger:multi-column"
      print-target="fms-multi-column-ledger-table"
      print-title="多栏账"
      :subjects="multiColumnSubjects"
      :show-subject="true"
      :auto-query="true"
      :start-month="queryParams.startMonth"
      :subject-id="queryParams.subjectId"
      @export="handleExport"
      @search="handleQuery"
    />
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      id="fms-multi-column-ledger-table"
      v-loading="loading"
      :data="result.rows"
      :row-class-name="getRowClassName"
      border
      stripe
      height="calc(100vh - 245px)"
    >
      <el-table-column align="center" label="日期" prop="accountDate" width="110" fixed="left" />
      <el-table-column align="center" label="凭证字号" width="110" fixed="left">
        <template #default="scope">
          <el-button
            v-if="scope.row.voucherId"
            v-hasPermi="['fms:voucher:query']"
            link
            type="primary"
            @click="openVoucher(scope.row)"
          >
            {{ scope.row.voucherNumber }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="摘要" min-width="160" prop="digest" fixed="left" />
      <el-table-column align="right" label="借方" width="125">
        <template #default="scope">{{ formatFmsEntryAmount(scope.row.debitAmount) }}</template>
      </el-table-column>
      <el-table-column align="right" label="贷方" width="125">
        <template #default="scope">{{ formatFmsEntryAmount(scope.row.creditAmount) }}</template>
      </el-table-column>
      <el-table-column align="center" label="方向" prop="balanceDirection" width="70" />
      <el-table-column align="right" label="余额" width="130">
        <template #default="scope">{{ formatFmsAmount(scope.row.balance) }}</template>
      </el-table-column>
      <el-table-column v-if="debitColumns.length" align="center" label="借方">
        <el-table-column
          v-for="column in debitColumns"
          :key="column.subjectId"
          align="right"
          :label="`${column.subjectCode}/${column.subjectName}`"
          min-width="145"
        >
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.columnAmounts?.[column.subjectId]) }}
          </template>
        </el-table-column>
      </el-table-column>
      <el-table-column v-if="creditColumns.length" align="center" label="贷方">
        <el-table-column
          v-for="column in creditColumns"
          :key="column.subjectId"
          align="right"
          :label="`${column.subjectCode}/${column.subjectName}`"
          min-width="145"
        >
          <template #default="scope">
            {{ formatFmsEntryAmount(scope.row.columnAmounts?.[column.subjectId]) }}
          </template>
        </el-table-column>
      </el-table-column>
    </el-table>
  </ContentWrap>
</template>
