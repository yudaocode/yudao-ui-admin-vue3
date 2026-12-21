<!-- 凭证汇总表页 -->
<script lang="ts" setup>
import type { FormInstance, TableColumnCtx } from 'element-plus'

import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'
import type {
  FmsVoucherStatisticsReqVO,
  FmsVoucherStatisticsRespVO
} from '@/api/fms/voucher/statistics'

import { getSimpleVoucherWordList } from '@/api/fms/config/voucher-word'
import { exportVoucherStatistics, getVoucherStatisticsList } from '@/api/fms/voucher/statistics'
import download from '@/utils/download'
import { formatDate } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { FmsPrintPreview } from '@/views/fms/components/print'
import { FmsVoucherWordSelect } from '@/views/fms/config/voucher-word/components'
import { useFmsStore } from '@/views/fms/store/fms'
import {
  buildPeriodFilename,
  formatPeriodLabel,
  formatFmsAmount,
  formatFmsEntryAmount,
  buildFmsTablePrintHtml
} from '@/views/fms/utils'

defineOptions({ name: 'FmsVoucherStatistics' })

const message = useMessage()
const router = useRouter()
const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)

const currentMonth = formatDate(new Date(), 'YYYY-MM')
const loading = ref(false)
const exportLoading = ref(false)
const monthRange = ref<string[]>([currentMonth, currentMonth]) // 凭证期间范围
const voucherWords = ref<FmsVoucherWordRespVO[]>([])
const list = ref<FmsVoucherStatisticsRespVO[]>([])
const queryParams = reactive<FmsVoucherStatisticsReqVO>(createDefaultQuery())
const queryFormRef = ref<FormInstance>()
const printPreviewRef = ref<InstanceType<typeof FmsPrintPreview>>()

watch(accountSetId, () => init())

/** 初始化凭证汇总页面 */
async function init() {
  if (!accountSetId.value) {
    voucherWords.value = []
    list.value = []
    return
  }
  queryParams.accountSetId = accountSetId.value
  const [wordList, accountingMonth] = await Promise.all([
    getSimpleVoucherWordList(accountSetId.value),
    fmsStore.loadCurrentMonth()
  ])
  voucherWords.value = wordList
  if (accountingMonth) {
    monthRange.value = [accountingMonth, accountingMonth]
    Object.assign(queryParams, createDefaultQuery(accountSetId.value, accountingMonth))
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
    list.value = await getVoucherStatisticsList(queryParams)
  } finally {
    loading.value = false
  }
}

/** 搜索凭证汇总 */
function handleQuery() {
  if (monthRange.value.length !== 2) {
    return
  }
  queryParams.startMonth = monthRange.value[0]
  queryParams.endMonth = monthRange.value[1]
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  const accountingMonth = fmsStore.getCurrentMonth || currentMonth
  monthRange.value = [accountingMonth, accountingMonth]
  Object.assign(queryParams, createDefaultQuery(accountSetId.value || 0, accountingMonth))
  handleRefresh()
}

/** 打开科目明细账 */
function openDetail(row: FmsVoucherStatisticsRespVO) {
  if (!checkPermi(['fms:ledger:detail:query'])) {
    return
  }
  router.push({
    path: '/fms/ledger/detail',
    query: {
      subjectId: row.subjectId,
      startMonth: queryParams.startMonth,
      endMonth: queryParams.endMonth
    }
  })
}

/** 导出凭证汇总表 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    const data = await exportVoucherStatistics(queryParams)
    download.excel(
      data,
      buildPeriodFilename('凭证汇总表', queryParams.startMonth, queryParams.endMonth)
    )
  } finally {
    exportLoading.value = false
  }
}

/** 打印凭证汇总表 */
function handlePrint() {
  const tableElement = document.getElementById('voucher-statistics-table')
  if (!tableElement) {
    message.error('未找到可打印的表格')
    return
  }
  printPreviewRef.value?.printHtml(
    buildFmsTablePrintHtml({
      title: '凭证汇总表',
      companyName: fmsStore.getAccountSet?.companyName || '',
      periodLabel: formatPeriodLabel(queryParams.startMonth, queryParams.endMonth),
      tableElement
    })
  )
}

/** 计算凭证汇总合计行 */
function getSummaries({
  columns,
  data
}: {
  columns: TableColumnCtx<FmsVoucherStatisticsRespVO>[]
  data: FmsVoucherStatisticsRespVO[]
}) {
  const totalRows = data.filter((item) => item.level === queryParams.minLevel)
  return columns.map((column, index) => {
    if (index === 0) {
      return '总计'
    }
    if (index === 1) {
      return ''
    }
    const amount = totalRows.reduce(
      (sum, item) => sum + Number(item[column.property as 'debitAmount' | 'creditAmount'] || 0),
      0
    )
    return formatFmsAmount(amount)
  })
}

/** 创建默认查询参数 */
function createDefaultQuery(
  accountId = 0,
  accountingMonth = currentMonth
): FmsVoucherStatisticsReqVO {
  return {
    accountSetId: accountId,
    startMonth: accountingMonth,
    endMonth: accountingMonth,
    minLevel: 1,
    maxLevel: 1
  }
}

/** 初始化 */
onMounted(init)
</script>

<template>
  <doc-alert title="【凭证】凭证管理" url="https://doc.iocoder.cn/fms/voucher/" />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="会计期间">
        <ElDatePicker
          v-model="monthRange"
          :clearable="false"
          class="!w-240px"
          end-placeholder="结束月份"
          start-placeholder="开始月份"
          type="monthrange"
          value-format="YYYY-MM"
        />
      </ElFormItem>
      <ElFormItem label="凭证字" prop="voucherWordId">
        <FmsVoucherWordSelect
          v-model="queryParams.voucherWordId"
          :options="voucherWords"
          clearable
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="凭证号">
        <div class="flex !w-240px items-center gap-8px [&_.el-input-number]:!w-105px">
          <ElInputNumber
            v-model="queryParams.minVoucherNumber"
            :controls="false"
            :min="1"
            placeholder="起始号"
          />
          <span>至</span>
          <ElInputNumber
            v-model="queryParams.maxVoucherNumber"
            :controls="false"
            :min="1"
            placeholder="结束号"
          />
        </div>
      </ElFormItem>
      <ElFormItem label="科目级次">
        <div class="flex !w-240px items-center gap-8px [&_.el-input-number]:!w-105px">
          <ElInputNumber v-model="queryParams.minLevel" :controls="false" :min="1" :max="10" />
          <span>至</span>
          <ElInputNumber v-model="queryParams.maxLevel" :controls="false" :min="1" :max="10" />
        </div>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="router.push({ name: 'FmsVoucherCreate' })"
          v-hasPermi="['fms:voucher:create']"
          v-if="fmsStore.isAccountSetWritable"
        >
          <Icon class="mr-5px" icon="ep:plus" /> 新增
        </ElButton>
        <ElButton type="primary" plain @click="handlePrint" v-hasPermi="['fms:voucher:print']">
          <Icon icon="ep:printer" class="mr-5px" /> 打印
        </ElButton>
        <ElButton
          type="success"
          plain
          :loading="exportLoading"
          @click="handleExport"
          v-hasPermi="['fms:voucher:statistics:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap class="[&_.el-table__footer-wrapper_td]:font-600">
    <ElTable
      id="voucher-statistics-table"
      v-loading="loading"
      :data="list"
      :summary-method="getSummaries"
      border
      show-summary
      stripe
    >
      <ElTableColumn label="科目编码" min-width="160" prop="subjectCode">
        <template #default="scope">
          <ElButton
            v-if="checkPermi(['fms:ledger:detail:query'])"
            link
            type="primary"
            @click="openDetail(scope.row)"
          >
            {{ scope.row.subjectCode }}
          </ElButton>
          <span v-else>{{ scope.row.subjectCode }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="科目名称" min-width="220" prop="subjectName" />
      <ElTableColumn align="right" label="借方金额" min-width="180" prop="debitAmount">
        <template #default="scope">{{ formatFmsEntryAmount(scope.row.debitAmount) }}</template>
      </ElTableColumn>
      <ElTableColumn align="right" label="贷方金额" min-width="180" prop="creditAmount">
        <template #default="scope">{{ formatFmsEntryAmount(scope.row.creditAmount) }}</template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 打印预览 -->
  <FmsPrintPreview ref="printPreviewRef" />
</template>
