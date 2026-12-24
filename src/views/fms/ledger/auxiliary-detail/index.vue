<!-- 核算项目明细账页 -->
<script lang="ts" setup>
import type { FmsAuxiliaryItemRespVO } from '@/api/fms/config/auxiliary/item'
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'
import type { FmsLedgerAuxiliaryDetailRespVO, FmsLedgerAuxiliaryListReqVO } from '@/api/fms/ledger'

import { getSimpleAuxiliaryItemList } from '@/api/fms/config/auxiliary/item'
import {
  exportLedgerAuxiliaryDetail,
  getLedgerAuxiliaryBalanceList,
  getLedgerAuxiliaryDetailList
} from '@/api/fms/ledger'
import { CommonStatusEnum } from '@/utils/constants'
import download from '@/utils/download'
import { formatDate } from '@/utils/date'
import { FmsAuxiliaryTypeSelect } from '@/views/fms/config/auxiliary/components'
import { FmsSubjectSelect } from '@/views/fms/config/subject/components'
import { FmsLedgerMonthRangePicker, FmsLedgerPrintButton } from '@/views/fms/ledger/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { buildPeriodFilename, formatFmsAmount, formatFmsEntryAmount } from '@/views/fms/utils'

defineOptions({ name: 'FmsAuxiliaryDetailLedger' })

const router = useRouter()
const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const exportLoading = ref(false)
const list = ref<FmsLedgerAuxiliaryDetailRespVO[]>([])
const types = ref<FmsAuxiliaryTypeRespVO[]>([]) // 辅助核算类别列表
const items = ref<FmsAuxiliaryItemRespVO[]>([]) // 辅助核算项目列表
const dataItemIds = ref<number[]>([]) // 有发生额的辅助项目编号
const itemKeyword = ref('')
const quickPanelCollapsed = ref(false) // 是否收起右侧快捷项目栏
const currentMonth = formatDate(new Date(), 'YYYY-MM')
const monthRange = ref<string[]>([currentMonth, currentMonth]) // 会计期间范围
const queryParams = reactive<FmsLedgerAuxiliaryListReqVO>({
  accountSetId: 0,
  startMonth: currentMonth,
  endMonth: currentMonth,
  auxiliaryTypeId: 0,
  auxiliaryItemId: 0
})
const selectedType = computed(() =>
  types.value.find((type) => type.id === queryParams.auxiliaryTypeId)
) // 选中的辅助核算类别
const selectedItem = computed(() =>
  items.value.find((item) => item.id === queryParams.auxiliaryItemId)
) // 选中的辅助核算项目
const selectedItemPrintText = computed(() =>
  selectedItem.value
    ? `辅助项目：${selectedType.value?.name} ${selectedItem.value.code}_${selectedItem.value.name}`
    : ''
)
const filteredItems = computed(() => {
  const keyword = itemKeyword.value.toLowerCase()
  return items.value
    .filter((item) => dataItemIds.value.includes(item.id))
    .filter((item) => !keyword || `${item.code} ${item.name}`.toLowerCase().includes(keyword))
})

watch(accountSetId, () => init())

/** 初始化核算项目明细账页面 */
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
    await loadItems()
  }
}

/** 处理辅助核算类别列表加载完成 */
function handleTypeLoaded(typeList: FmsAuxiliaryTypeRespVO[]) {
  types.value = typeList
  if (!types.value.some((type) => type.id === queryParams.auxiliaryTypeId)) {
    queryParams.auxiliaryTypeId = types.value[0]?.id || 0
  }
  loadItems()
}

/** 加载辅助项目并查询有发生额的项目 */
async function loadItems() {
  list.value = []
  items.value = []
  dataItemIds.value = []
  queryParams.auxiliaryItemId = 0
  if (!accountSetId.value || !queryParams.auxiliaryTypeId) {
    return
  }
  items.value = await getSimpleAuxiliaryItemList(
    accountSetId.value,
    queryParams.auxiliaryTypeId,
    CommonStatusEnum.ENABLE
  )
  const balances = await getLedgerAuxiliaryBalanceList({
    accountSetId: accountSetId.value,
    startMonth: monthRange.value[0],
    endMonth: monthRange.value[1],
    auxiliaryTypeId: queryParams.auxiliaryTypeId,
    subjectId: queryParams.subjectId
  })
  // 右侧快捷项目只展示查询期间内实际发生过的项目；期初或历史余额不作为本期候选
  dataItemIds.value = balances
    .filter(
      (item) =>
        Number(item.periodDebitAmount || 0) !== 0 || Number(item.periodCreditAmount || 0) !== 0
    )
    .map((item) => item.auxiliaryItemId)
  queryParams.auxiliaryItemId = dataItemIds.value[0] || 0
  await handleRefresh()
}

/** 处理辅助类别变化 */
async function handleTypeChange() {
  itemKeyword.value = ''
  await loadItems()
}

/** 查询核算项目明细账 */
async function handleRefresh() {
  if (!accountSetId.value || !queryParams.auxiliaryItemId || monthRange.value.length !== 2) {
    list.value = []
    return
  }
  Object.assign(queryParams, {
    accountSetId: accountSetId.value,
    startMonth: monthRange.value[0],
    endMonth: monthRange.value[1]
  })
  loading.value = true
  try {
    list.value = await getLedgerAuxiliaryDetailList(queryParams)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  loadItems()
}

/** 重置搜索条件 */
async function handleReset() {
  const accountingMonth = await fmsStore.loadCurrentMonth()
  monthRange.value = [accountingMonth || currentMonth, accountingMonth || currentMonth]
  queryParams.auxiliaryTypeId = types.value[0]?.id || 0
  queryParams.subjectId = undefined
  itemKeyword.value = ''
  await loadItems()
}

/** 处理辅助项目点击 */
function handleItemClick(auxiliaryItemId: number) {
  queryParams.auxiliaryItemId = auxiliaryItemId
  handleRefresh()
}

/** 获得汇总行样式类名 */
function getRowClassName({ row }: { row: FmsLedgerAuxiliaryDetailRespVO }) {
  return row.rowType === 2 ? '' : '[--el-table-tr-bg-color:var(--el-fill-color-light)] font-600'
}

/** 打开凭证详情 */
function openVoucher(row: FmsLedgerAuxiliaryDetailRespVO) {
  router.push({ name: 'FmsVoucherCreate', query: { id: row.voucherId } })
}

/** 导出核算项目明细账 */
async function handleExport() {
  if (!queryParams.auxiliaryItemId) {
    return
  }
  exportLoading.value = true
  try {
    const data = await exportLedgerAuxiliaryDetail(queryParams)
    download.excel(
      data,
      buildPeriodFilename('核算项目明细账', queryParams.startMonth, queryParams.endMonth)
    )
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(init)
</script>

<template>
  <DocAlert title="【账簿】账簿管理" url="https://doc.iocoder.cn/fms/ledger/" />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm class="-mb-15px" :inline="true" label-width="68px">
      <ElFormItem label="会计期间">
        <FmsLedgerMonthRangePicker v-model="monthRange" />
      </ElFormItem>
      <ElFormItem label="辅助类">
        <FmsAuxiliaryTypeSelect
          v-model="queryParams.auxiliaryTypeId"
          :clearable="false"
          class="!w-240px"
          @change="handleTypeChange"
          @loaded="handleTypeLoaded"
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
          :center-text="selectedItemPrintText"
          :end-month="monthRange[1]"
          permission-prefix="fms:ledger:detail"
          :start-month="monthRange[0]"
          target="fms-auxiliary-detail-ledger-table"
          title="核算项目明细账"
        />
        <ElButton
          v-hasPermi="['fms:ledger:detail:export']"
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

  <!-- 核算项目和明细账列表 -->
  <ContentWrap>
    <div v-if="selectedItem" class="pb-12px font-600">
      {{ selectedType?.name }}：{{ selectedItem.code }}_{{ selectedItem.name }}
    </div>
    <div class="flex items-stretch gap-12px">
      <ElTable
        id="fms-auxiliary-detail-ledger-table"
        v-loading="loading"
        :data="list"
        :row-class-name="getRowClassName"
        border
        stripe
        height="calc(100vh - 300px)"
        class="flex-1"
      >
        <ElTableColumn align="center" label="日期" prop="accountDate" width="110" />
        <ElTableColumn align="center" label="凭证字号" width="110">
          <template #default="scope">
            <ElButton
              v-if="scope.row.voucherId"
              v-hasPermi="['fms:voucher:query']"
              link
              type="primary"
              @click="openVoucher(scope.row)"
            >
              {{ scope.row.voucherNumber }}
            </ElButton>
          </template>
        </ElTableColumn>
        <ElTableColumn label="摘要" min-width="180" prop="digest" />
        <ElTableColumn align="right" label="借方" width="140">
          <template #default="scope">{{ formatFmsEntryAmount(scope.row.debitAmount) }}</template>
        </ElTableColumn>
        <ElTableColumn align="right" label="贷方" width="140">
          <template #default="scope">{{ formatFmsEntryAmount(scope.row.creditAmount) }}</template>
        </ElTableColumn>
        <ElTableColumn align="center" label="方向" prop="balanceDirection" width="80" />
        <ElTableColumn align="right" label="余额" width="150">
          <template #default="scope">{{ formatFmsAmount(scope.row.balance) }}</template>
        </ElTableColumn>
      </ElTable>
      <div
        v-if="!quickPanelCollapsed"
        class="h-[calc(100vh-300px)] flex-[0_0_240px] border-l border-l-[var(--el-border-color-lighter)] border-l-solid pl-14px"
      >
        <div class="mb-8px flex items-center justify-between">
          <span class="text-14px font-600">快捷项目</span>
          <ElTooltip content="收起快捷项目" placement="top">
            <ElButton class="!h-28px !w-28px" circle plain @click="quickPanelCollapsed = true">
              <Icon icon="ep:arrow-right" />
            </ElButton>
          </ElTooltip>
        </div>
        <ElInput v-model="itemKeyword" clearable placeholder="搜索辅助项目" prefix-icon="Search" />
        <div class="mt-12px h-[calc(100%-80px)] overflow-auto">
          <button
            v-for="item in filteredItems"
            :key="item.id"
            type="button"
            class="flex w-full cursor-pointer flex-col gap-3px rounded-4px border-0 bg-transparent px-10px py-9px text-left text-[var(--el-text-color-regular)] hover:bg-[var(--el-color-primary-light-9)] hover:text-[var(--el-color-primary)]"
            :class="{
              '!bg-[var(--el-color-primary-light-9)] !text-[var(--el-color-primary)]':
                item.id === queryParams.auxiliaryItemId
            }"
            @click="handleItemClick(item.id)"
          >
            <span>{{ item.code }}</span>
            <span>{{ item.name }}</span>
          </button>
          <ElEmpty v-if="!filteredItems.length" description="暂无辅助项目" :image-size="64" />
        </div>
      </div>
      <div
        v-else
        class="h-[calc(100vh-300px)] flex-[0_0_36px] border-l border-l-[var(--el-border-color-lighter)] border-l-solid pl-8px"
      >
        <ElTooltip content="展开快捷项目" placement="top">
          <ElButton class="!h-28px !w-28px" circle plain @click="quickPanelCollapsed = false">
            <Icon icon="ep:arrow-left" />
          </ElButton>
        </ElTooltip>
      </div>
    </div>
  </ContentWrap>
</template>
