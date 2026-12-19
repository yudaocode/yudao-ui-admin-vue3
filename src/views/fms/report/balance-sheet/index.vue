<!-- 资产负债表页 -->
<script lang="ts" setup>
import type { FmsReportItemRespVO, FmsReportListReqVO } from '@/api/fms/report'
import type {
  FmsBalanceSheetCheckRespVO,
  FmsBalanceSheetRowRespVO
} from '@/api/fms/report/balance-sheet'

import {
  checkBalanceSheet,
  exportBalanceSheet,
  getBalanceSheet
} from '@/api/fms/report/balance-sheet'
import download from '@/utils/download'
import {
  FmsReportFormulaForm,
  FmsReportCheckAlert,
  FmsReportPeriodBar,
  FmsReportPrintButton
} from '@/views/fms/report/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { FMS_REPORT_TYPE } from '@/utils/constants'
import { formatFmsAmount } from '@/views/fms/utils'

defineOptions({ name: 'FmsBalanceSheet' })

const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const exportLoading = ref(false)
const list = ref<FmsBalanceSheetRowRespVO[]>([])
const checkResult = ref<FmsBalanceSheetCheckRespVO>()
const periodLabel = ref('') // 会计期间文本，用于导出文件名
const queryParams = reactive<FmsReportListReqVO>({
  accountSetId: 0,
  startMonth: '',
  endMonth: ''
})
const formulaFormRef = ref<InstanceType<typeof FmsReportFormulaForm>>()

watch(accountSetId, () => handleRefresh())

/** 刷新资产负债表和检查结果 */
async function handleRefresh() {
  if (!accountSetId.value || !queryParams.endMonth) {
    list.value = []
    checkResult.value = undefined
    return
  }
  loading.value = true
  try {
    queryParams.accountSetId = accountSetId.value
    list.value = await getBalanceSheet(queryParams)
    checkResult.value = await checkBalanceSheet(queryParams)
  } finally {
    loading.value = false
  }
}

/** 工具栏查询 */
async function handleQuery(value: { startMonth: string; endMonth: string; label: string }) {
  periodLabel.value = value.label
  Object.assign(queryParams, value, { accountSetId: accountSetId.value })
  await handleRefresh()
}

/** 导出资产负债表 */
async function handleExport() {
  exportLoading.value = true
  try {
    const data = await exportBalanceSheet(queryParams)
    download.excel(data, `资产负债表-${periodLabel.value}.xls`)
  } finally {
    exportLoading.value = false
  }
}

/** 项目名称样式：按层级缩进，汇总项加粗 */
function itemClass(level?: number, editable?: boolean, rowNo?: number) {
  return [{ 'pl-16px': level === 2, 'pl-32px': level === 3, 'font-600': !editable && rowNo }]
}

/** 打开公式编辑弹窗 */
function openFormula(row: FmsBalanceSheetRowRespVO, asset: boolean) {
  const item = {
    id: asset ? row.assetId : row.liabilityId,
    name: asset ? row.assetName : row.liabilityName,
    formula: asset ? row.assetFormula : row.liabilityFormula
  } as FmsReportItemRespVO
  formulaFormRef.value?.open(item, 'balance')
}
</script>

<template>
  <doc-alert title="【报表】财务报表" url="https://doc.iocoder.cn/fms/report/" />
  <!-- 工具栏 -->
  <ContentWrap>
    <FmsReportPeriodBar @query="handleQuery">
      <FmsReportPrintButton
        v-hasPermi="['fms:report:balance-sheet:print']"
        :disabled="!queryParams.endMonth"
        :period-label="periodLabel"
        target="fms-balance-sheet-table"
        title="资产负债表"
      />
      <el-button
        v-hasPermi="['fms:report:balance-sheet:export']"
        :disabled="!queryParams.endMonth"
        :loading="exportLoading"
        type="success"
        plain
        @click="handleExport"
      >
        <Icon icon="ep:download" class="mr-5px" />
        导出
      </el-button>
    </FmsReportPeriodBar>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <FmsReportCheckAlert :result="checkResult" :report-type="FMS_REPORT_TYPE.BALANCE_SHEET" />
    <el-table
      id="fms-balance-sheet-table"
      v-loading="loading"
      :data="list"
      border
      height="calc(100vh - 250px)"
    >
      <el-table-column label="资产" min-width="210">
        <template #default="scope">
          <div class="flex items-center gap-4px">
            <span
              :class="
                itemClass(scope.row.assetLevel, scope.row.assetEditable, scope.row.assetRowNo)
              "
            >
              {{ scope.row.assetName }}
            </span>
            <el-button
              v-if="scope.row.assetEditable && fmsStore.isAccountSetWritable"
              v-hasPermi="['fms:report:balance-sheet:update']"
              link
              type="primary"
              title="编辑公式"
              @click="openFormula(scope.row, true)"
            >
              <Icon icon="ep:edit-pen" />
            </el-button>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="行次" width="64" align="center">
        <template #default="scope">{{ scope.row.assetRowNo || '' }}</template>
      </el-table-column>
      <el-table-column label="期末余额" width="140" align="right">
        <template #default="scope">{{ formatFmsAmount(scope.row.assetClosingAmount) }}</template>
      </el-table-column>
      <el-table-column label="年初余额" width="140" align="right">
        <template #default="scope">{{ formatFmsAmount(scope.row.assetOpeningAmount) }}</template>
      </el-table-column>
      <el-table-column label="负债和所有者权益" min-width="250">
        <template #default="scope">
          <div class="flex items-center gap-4px">
            <span
              :class="
                itemClass(
                  scope.row.liabilityLevel,
                  scope.row.liabilityEditable,
                  scope.row.liabilityRowNo
                )
              "
            >
              {{ scope.row.liabilityName }}
            </span>
            <el-button
              v-if="scope.row.liabilityEditable && fmsStore.isAccountSetWritable"
              v-hasPermi="['fms:report:balance-sheet:update']"
              link
              type="primary"
              title="编辑公式"
              @click="openFormula(scope.row, false)"
            >
              <Icon icon="ep:edit-pen" />
            </el-button>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="行次" width="64" align="center">
        <template #default="scope">{{ scope.row.liabilityRowNo || '' }}</template>
      </el-table-column>
      <el-table-column label="期末余额" width="140" align="right">
        <template #default="scope">
          {{ formatFmsAmount(scope.row.liabilityClosingAmount) }}
        </template>
      </el-table-column>
      <el-table-column label="年初余额" width="140" align="right">
        <template #default="scope">
          {{ formatFmsAmount(scope.row.liabilityOpeningAmount) }}
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <!-- 公式编辑弹窗 -->
  <FmsReportFormulaForm ref="formulaFormRef" @success="handleRefresh" />
</template>
