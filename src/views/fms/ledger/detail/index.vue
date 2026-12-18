<!-- 明细账页 -->
<script lang="ts" setup>
import type { ElTree } from 'element-plus'

import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type { FmsLedgerDetailRespVO, FmsLedgerListReqVO } from '@/api/fms/ledger'

import {
  exportLedgerDetail,
  getLedgerDetailList,
  getLedgerDetailSubjectList
} from '@/api/fms/ledger'
import download from '@/utils/download'
import { formatDate } from '@/utils/date'
import { parseId } from '@/utils'
import { handleTree, treeToList } from '@/utils/tree'
import { FmsLedgerSearchBar } from '@/views/fms/ledger/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { buildPeriodFilename, formatFmsAmount, formatFmsEntryAmount } from '@/views/fms/utils'

defineOptions({ name: 'FmsDetailLedger' })

const router = useRouter()
const route = useRoute()
const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const exportLoading = ref(false)
const list = ref<FmsLedgerDetailRespVO[]>([])
const subjects = ref<FmsSubjectRespVO[]>([]) // 会计科目树
const subjectKeyword = ref('')
const subjectTreeRef = ref<InstanceType<typeof ElTree>>()
const currentMonth = formatDate(new Date(), 'YYYY-MM')
const queryParams = reactive<FmsLedgerListReqVO>({
  accountSetId: 0,
  startMonth: currentMonth,
  endMonth: currentMonth
})

watch(accountSetId, () => init())
watch(subjectKeyword, (value) => subjectTreeRef.value?.filter(value))

/** 初始化明细账页面 */
async function init() {
  if (!accountSetId.value) {
    subjects.value = []
    list.value = []
    return
  }
  queryParams.accountSetId = accountSetId.value
  const accountingMonth = await fmsStore.loadCurrentMonth()
  queryParams.startMonth = String(route.query.startMonth || accountingMonth || currentMonth)
  queryParams.endMonth = String(route.query.endMonth || accountingMonth || currentMonth)
  queryParams.subjectId = parseId(route.query.subjectId) || 0
  await loadSubjectTree()
  await handleRefresh()
}

/** 按查询期间加载有发生额的科目树，并保留当前科目选择 */
async function loadSubjectTree() {
  if (!accountSetId.value) {
    subjects.value = []
    return
  }
  const subjectList = await getLedgerDetailSubjectList({
    accountSetId: accountSetId.value,
    startMonth: queryParams.startMonth,
    endMonth: queryParams.endMonth
  })
  subjects.value = handleTree(subjectList)
  const subjectIds = treeToList<FmsSubjectRespVO[]>(subjects.value).map((subject) => subject.id)
  if (!queryParams.subjectId || !subjectIds.includes(queryParams.subjectId)) {
    queryParams.subjectId = subjectIds[0] || 0
  }
  await nextTick()
  subjectTreeRef.value?.setCurrentKey(queryParams.subjectId)
}

/** 刷新列表 */
async function handleRefresh() {
  if (!accountSetId.value || !queryParams.subjectId) {
    return
  }
  loading.value = true
  try {
    list.value = await getLedgerDetailList(queryParams)
  } finally {
    loading.value = false
  }
}

/** 处理查询条件变化 */
async function handleQuery(value: Omit<FmsLedgerListReqVO, 'accountSetId'>) {
  const periodChanged =
    value.startMonth !== queryParams.startMonth || value.endMonth !== queryParams.endMonth
  Object.assign(queryParams, value, { accountSetId: accountSetId.value })
  if (periodChanged) {
    await loadSubjectTree()
  }
  if (queryParams.subjectId) {
    subjectTreeRef.value?.setCurrentKey(queryParams.subjectId)
  }
  await handleRefresh()
}

/** 处理科目树点击 */
function handleSubjectClick(subject: FmsSubjectRespVO) {
  queryParams.subjectId = subject.id
  handleRefresh()
}

/** 按编码或名称过滤科目 */
function filterSubject(value: string, data: FmsSubjectRespVO) {
  if (!value) {
    return true
  }
  return `${data.code} ${data.name}`.toLowerCase().includes(value.toLowerCase())
}

/** 获得科目展示文本 */
function getSubjectLabel(subject: FmsSubjectRespVO) {
  return `${subject.code} ${subject.name}`
}

/** 获得汇总行样式类名 */
function getRowClassName({ row }: { row: FmsLedgerDetailRespVO }) {
  return row.rowType === 2 ? '' : '[--el-table-tr-bg-color:var(--el-fill-color-light)] font-600'
}

/** 打开凭证详情 */
function openVoucher(row: FmsLedgerDetailRespVO) {
  router.push({ path: '/fms/voucher/create', query: { id: row.voucherId } })
}

/** 导出明细账 */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportLedgerDetail(queryParams)
    download.excel(
      data,
      buildPeriodFilename('明细账', queryParams.startMonth, queryParams.endMonth)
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
      permission-prefix="fms:ledger:detail"
      print-target="fms-detail-ledger-table"
      print-title="明细账"
      :subjects="subjects"
      :show-subject="true"
      :auto-query="true"
      :start-month="queryParams.startMonth"
      :subject-id="queryParams.subjectId"
      @export="handleExport"
      @search="handleQuery"
    />
  </ContentWrap>

  <!-- 科目树和明细账列表 -->
  <ContentWrap>
    <div class="flex gap-16px">
      <div
        class="h-[calc(100vh-265px)] flex-[0_0_260px] overflow-auto border-r border-r-[var(--el-border-color-lighter)] border-r-solid pr-14px [&_.el-tree]:mt-12px"
      >
        <el-input v-model="subjectKeyword" clearable placeholder="搜索科目" prefix-icon="Search" />
        <el-tree
          ref="subjectTreeRef"
          :data="subjects"
          :filter-node-method="filterSubject"
          :props="{ label: getSubjectLabel, children: 'children' }"
          :current-node-key="queryParams.subjectId"
          node-key="id"
          highlight-current
          @node-click="handleSubjectClick"
        />
      </div>
      <el-table
        id="fms-detail-ledger-table"
        v-loading="loading"
        :data="list"
        :row-class-name="getRowClassName"
        border
        stripe
        height="calc(100vh - 265px)"
        class="flex-1"
      >
        <el-table-column align="center" label="日期" prop="accountDate" width="110" />
        <el-table-column align="center" label="凭证字号" width="110">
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
        <el-table-column label="摘要" min-width="180" prop="digest" />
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
    </div>
  </ContentWrap>
</template>
