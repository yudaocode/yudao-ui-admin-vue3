<!-- 凭证列表页 -->
<script lang="ts" setup>
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'
import type { FmsVoucherPageReqVO, FmsVoucherRespVO } from '@/api/fms/voucher'
import type { FormInstance } from 'element-plus'

import dayjs from 'dayjs'

import { getSimpleSubjectList } from '@/api/fms/config/subject'
import { getSimpleVoucherWordList } from '@/api/fms/config/voucher-word'
import {
  deleteVoucherList,
  exportVoucher,
  getVoucherPage,
  getVoucherPrintList,
  updateVoucherReviewStatus
} from '@/api/fms/voucher'
import { DICT_TYPE, FMS_VOUCHER_STATUS } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter, formatDate, getMonthRange } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { FmsSubjectSelect } from '@/views/fms/config/subject/components'
import { FmsVoucherWordSelect } from '@/views/fms/config/voucher-word/components'
import { useFmsStore } from '@/views/fms/store/fms'
import { formatFmsEntryAmount } from '@/views/fms/utils'
import { UserSelect } from '@/views/system/user/components'

import { buildVoucherListPrintHtml, FmsVoucherPrintForm } from '../components'
import FmsVoucherAttachmentForm from './modules/attachment-form.vue'
import FmsVoucherImportForm from './modules/import-form.vue'
import FmsVoucherMoveForm from './modules/move-form.vue'
import FmsVoucherTidyForm from './modules/tidy-form.vue'

defineOptions({ name: 'FmsVoucherList' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()
const fmsStore = useFmsStore()
const voucherStatusOptions = getIntDictOptions(DICT_TYPE.FMS_VOUCHER_STATUS)

const loading = ref(false)
const total = ref(0)
const list = ref<FmsVoucherRespVO[]>([])
const queryParams = reactive<FmsVoucherPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  accountSetId: 0
})
const queryFormRef = ref<FormInstance>()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const selectedRows = ref<FmsVoucherRespVO[]>([]) // 选中的凭证列表
const voucherWords = ref<FmsVoucherWordRespVO[]>([])
const subjects = ref<FmsSubjectRespVO[]>([]) // 会计科目树
const monthRange = ref<string[]>([dayjs().format('YYYY-MM'), dayjs().format('YYYY-MM')]) // 凭证期间范围
const moveFormRef = ref<InstanceType<typeof FmsVoucherMoveForm>>()
const importFormRef = ref<InstanceType<typeof FmsVoucherImportForm>>()
const tidyFormRef = ref<InstanceType<typeof FmsVoucherTidyForm>>()
const printFormRef = ref<InstanceType<typeof FmsVoucherPrintForm>>()
const attachmentFormRef = ref<InstanceType<typeof FmsVoucherAttachmentForm>>()

watch(accountSetId, () => init())

/** 初始化凭证列表页面 */
async function init() {
  if (!accountSetId.value) {
    list.value = []
    return
  }
  queryParams.accountSetId = accountSetId.value
  const [wordList, subjectList, accountingMonth] = await Promise.all([
    getSimpleVoucherWordList(accountSetId.value),
    getSimpleSubjectList({ accountSetId: accountSetId.value }),
    fmsStore.loadCurrentMonth()
  ])
  voucherWords.value = wordList
  subjects.value = subjectList
  if (accountingMonth) {
    monthRange.value = [accountingMonth, accountingMonth]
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
    const data = await getVoucherPage(buildQueryParams())
    list.value = data.list
    total.value = data.total
    selectedRows.value = []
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
  const accountingMonth = fmsStore.getCurrentMonth || dayjs().format('YYYY-MM')
  monthRange.value = [accountingMonth, accountingMonth]
  queryParams.minAmount = undefined
  queryParams.maxAmount = undefined
  handleQuery()
}

/** 处理更多操作 */
async function handleMoreCommand(
  command: 'print' | 'printList' | 'export' | 'import' | 'move' | 'tidy'
) {
  if (!accountSetId.value) {
    return
  }
  switch (command) {
    case 'print':
      await handlePrintVoucher()
      return
    case 'printList':
      await handlePrintList()
      return
    case 'export':
      await handleExport()
      return
    case 'import':
      importFormRef.value?.open(accountSetId.value)
      return
    default:
      break
  }
  if (!voucherWords.value.length) {
    message.warning('请先设置凭证字')
    return
  }
  const defaultMonth = monthRange.value[1] || fmsStore.getCurrentMonth || dayjs().format('YYYY-MM')
  const formRef = command === 'move' ? moveFormRef : tidyFormRef
  formRef.value?.open(accountSetId.value, defaultMonth, voucherWords.value)
}

/** 打印凭证 */
async function handlePrintVoucher(row?: FmsVoucherRespVO) {
  if (!accountSetId.value) {
    return
  }
  let vouchers = row ? [row] : selectedRows.value
  if (!vouchers.length) {
    vouchers = await getAllVoucherList()
  }
  if (!vouchers.length) {
    message.warning('暂无可打印的凭证')
    return
  }
  printFormRef.value?.open(accountSetId.value, fmsStore.getAccountSet?.companyName || '', vouchers)
}

/** 打印凭证列表 */
async function handlePrintList() {
  const vouchers = await getAllVoucherList()
  if (!vouchers.length) {
    message.warning('暂无可打印的凭证')
    return
  }
  const startPeriod = formatDate(`${monthRange.value[0]}-01`, 'YYYY年第MM期')
  const endPeriod = formatDate(`${monthRange.value[1]}-01`, 'YYYY年第MM期')
  printFormRef.value?.previewHtml(
    buildVoucherListPrintHtml(
      fmsStore.getAccountSet?.companyName || '',
      startPeriod === endPeriod ? startPeriod : `${startPeriod} 至 ${endPeriod}`,
      vouchers
    )
  )
}

/** 删除凭证 */
async function handleDelete(row: FmsVoucherRespVO) {
  if (!accountSetId.value) {
    return
  }
  try {
    await message.delConfirm(
      `确认删除凭证“${row.voucherWordName}-${row.voucherNumber}”吗？删除后会产生断号`
    )
  } catch {
    return
  }
  await deleteVoucherList(accountSetId.value, [row.id])
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 查询全部凭证 */
async function getAllVoucherList() {
  loading.value = true
  try {
    return await getVoucherPrintList(buildQueryParams())
  } finally {
    loading.value = false
  }
}

/** 构建凭证查询参数 */
function buildQueryParams(ids?: number[]): FmsVoucherPageReqVO {
  const params: FmsVoucherPageReqVO = { ...queryParams }
  if (ids?.length) {
    params.ids = ids
  }
  if (monthRange.value.length === 2) {
    const [beginTime] = getMonthRange(monthRange.value[0])
    const [, endTime] = getMonthRange(monthRange.value[1])
    params.voucherTime = [beginTime, endTime]
  }
  return params
}

/** 打开凭证详情 */
function openVoucher(row: FmsVoucherRespVO) {
  router.push({
    path: '/fms/voucher/create',
    query: {
      id: row.id,
      ids: list.value.map((item) => item.id).join(',')
    }
  })
}

/** 打开凭证附件弹窗 */
function openAttachmentDialog(row: FmsVoucherRespVO) {
  if (!accountSetId.value) {
    return
  }
  attachmentFormRef.value?.open(accountSetId.value, row)
}

/** 判断凭证附件是否可编辑 */
function canEditVoucherAttachments(row: FmsVoucherRespVO) {
  return (
    fmsStore.isAccountSetWritable &&
    row.status === FMS_VOUCHER_STATUS.PENDING_REVIEW &&
    !row.closingGenerated &&
    checkPermi(['fms:voucher:update'])
  )
}

/** 审核或反审核凭证 */
async function handleReview(row: FmsVoucherRespVO, status: number) {
  if (!accountSetId.value) {
    return
  }
  try {
    await message.confirm(
      status === FMS_VOUCHER_STATUS.APPROVED ? '确认审核该凭证吗？' : '确认反审核该凭证吗？'
    )
  } catch {
    return
  }
  await updateVoucherReviewStatus(accountSetId.value, [row.id], status)
  message.success(t('common.operationSuccess'))
  await handleRefresh()
}

/** 批量审核或反审核凭证 */
async function handleBatchReview(status: number) {
  if (!accountSetId.value || !selectedRows.value.length) {
    return
  }
  const rows = selectedRows.value.filter((row) =>
    status === FMS_VOUCHER_STATUS.APPROVED
      ? row.status === FMS_VOUCHER_STATUS.PENDING_REVIEW
      : row.status === FMS_VOUCHER_STATUS.APPROVED
  )
  if (!rows.length) {
    message.warning('所选凭证不符合当前审核操作')
    return
  }
  try {
    await message.confirm(
      status === FMS_VOUCHER_STATUS.APPROVED
        ? `确认审核选中的 ${rows.length} 张凭证吗？`
        : `确认反审核选中的 ${rows.length} 张凭证吗？`
    )
  } catch {
    return
  }
  await updateVoucherReviewStatus(
    accountSetId.value,
    rows.map((row) => row.id),
    status
  )
  message.success(t('common.operationSuccess'))
  await handleRefresh()
}

/** 处理凭证选择变化 */
function handleSelectionChange(rows: FmsVoucherRespVO[]) {
  selectedRows.value = rows
}

/** 批量删除凭证 */
async function handleDeleteBatch() {
  if (!accountSetId.value) {
    return
  }
  const rows = selectedRows.value
  if (rows.some((row) => row.status === FMS_VOUCHER_STATUS.APPROVED)) {
    message.warning('批量删除不能包含已审核凭证')
    return
  }
  try {
    await message.delConfirm(`确认删除选中的 ${rows.length} 张凭证吗？删除后会产生断号`)
  } catch {
    return
  }
  await deleteVoucherList(
    accountSetId.value,
    rows.map((row) => row.id)
  )
  selectedRows.value = []
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 导出凭证 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  loading.value = true
  try {
    const ids = selectedRows.value.length ? selectedRows.value.map((row) => row.id) : undefined
    const data = await exportVoucher(buildQueryParams(ids))
    download.excel(data, '凭证列表.xls')
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(init)
</script>

<template>
  <DocAlert title="【凭证】凭证管理" url="https://doc.iocoder.cn/fms/voucher/" />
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
          type="monthrange"
          value-format="YYYY-MM"
          start-placeholder="开始月份"
          end-placeholder="结束月份"
          class="!w-240px"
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
      <ElFormItem label="凭证号" prop="voucherNumber">
        <ElInputNumber
          v-model="queryParams.voucherNumber"
          :controls="false"
          :min="1"
          class="!w-240px"
          placeholder="请输入凭证号"
        />
      </ElFormItem>
      <ElFormItem label="摘要" prop="digest">
        <ElInput
          v-model="queryParams.digest"
          clearable
          class="!w-240px"
          placeholder="请输入摘要"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="科目" prop="subjectId">
        <FmsSubjectSelect
          v-model="queryParams.subjectId"
          :options="subjects"
          clearable
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="金额">
        <div class="flex !w-240px items-center gap-6px [&_.el-input-number]:!w-106px">
          <ElInputNumber
            v-model="queryParams.minAmount"
            :controls="false"
            :min="0"
            :precision="2"
            placeholder="最小金额"
          />
          <span>至</span>
          <ElInputNumber
            v-model="queryParams.maxAmount"
            :controls="false"
            :min="0"
            :precision="2"
            placeholder="最大金额"
          />
        </div>
      </ElFormItem>
      <ElFormItem label="制单人" prop="creatorUserId">
        <UserSelect v-model="queryParams.creatorUserId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" clearable class="!w-240px" placeholder="请选择状态">
          <ElOption
            v-for="item in voucherStatusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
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
        <ElDropdown
          v-if="
            checkPermi([
              'fms:voucher:print',
              'fms:voucher:export',
              'fms:voucher:import',
              'fms:voucher:move',
              'fms:voucher:tidy'
            ])
          "
          class="ml-12px"
          trigger="click"
          @command="handleMoreCommand"
        >
          <ElButton>更多<Icon icon="ep:arrow-down" class="ml-5px" /></ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem v-if="checkPermi(['fms:voucher:print'])" command="print">
                打印凭证
              </ElDropdownItem>
              <ElDropdownItem v-if="checkPermi(['fms:voucher:print'])" command="printList">
                打印列表
              </ElDropdownItem>
              <ElDropdownItem v-if="checkPermi(['fms:voucher:export'])" command="export">
                导出
              </ElDropdownItem>
              <ElDropdownItem
                v-if="fmsStore.isAccountSetWritable && checkPermi(['fms:voucher:import'])"
                command="import"
              >
                导入凭证
              </ElDropdownItem>
              <ElDropdownItem
                v-if="fmsStore.isAccountSetWritable && checkPermi(['fms:voucher:move'])"
                command="move"
                divided
              >
                移动凭证
              </ElDropdownItem>
              <ElDropdownItem
                v-if="fmsStore.isAccountSetWritable && checkPermi(['fms:voucher:tidy'])"
                command="tidy"
              >
                整理凭证
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <div
      v-if="selectedRows.length && fmsStore.isAccountSetWritable"
      class="mb-12px flex min-h-44px items-center gap-10px border border-[var(--el-color-primary-light-7)] border-solid bg-[var(--el-color-primary-light-9)] px-14px text-[var(--el-color-primary)]"
    >
      <span>已选择 {{ selectedRows.length }} 张凭证</span>
      <ElButton
        @click="handleBatchReview(FMS_VOUCHER_STATUS.APPROVED)"
        v-hasPermi="['fms:voucher:review']"
      >
        批量审核
      </ElButton>
      <ElButton
        @click="handleBatchReview(FMS_VOUCHER_STATUS.PENDING_REVIEW)"
        v-hasPermi="['fms:voucher:review']"
      >
        批量反审核
      </ElButton>
      <ElButton type="danger" @click="handleDeleteBatch" v-hasPermi="['fms:voucher:delete']">
        批量删除
      </ElButton>
    </div>

    <ElTable
      v-loading="loading"
      :data="list"
      stripe
      :show-overflow-tooltip="true"
      @selection-change="handleSelectionChange"
    >
      <ElTableColumn
        v-if="fmsStore.isAccountSetWritable"
        :selectable="(row) => !row.closingGenerated"
        type="selection"
        width="46"
      />
      <ElTableColumn
        :formatter="dateColumnFormatter"
        align="center"
        label="日期"
        prop="voucherTime"
        width="110"
      />
      <ElTableColumn align="center" label="凭证字号" width="110">
        <template #default="scope">
          <ElButton link type="primary" @click="openVoucher(scope.row)">
            {{ scope.row.voucherWordName }}-{{ scope.row.voucherNumber }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="附件" width="72">
        <template #default="scope">
          <ElButton
            v-if="scope.row.attachmentUrls?.length || canEditVoucherAttachments(scope.row)"
            link
            type="primary"
            @click="openAttachmentDialog(scope.row)"
          >
            <Icon icon="ep:paperclip" /> {{ scope.row.attachmentUrls?.length || 0 }}
          </ElButton>
          <span v-else
            ><Icon icon="ep:paperclip" /> {{ scope.row.attachmentUrls?.length || 0 }}</span
          >
        </template>
      </ElTableColumn>
      <ElTableColumn label="摘要" min-width="190">
        <template #default="scope">
          <div
            class="[&>div]:min-h-28px [&>div]:overflow-hidden [&>div]:border-b [&>div]:border-[var(--el-border-color-lighter)] [&>div]:border-b-dashed [&>div]:leading-28px [&>div]:text-ellipsis [&>div]:whitespace-nowrap [&>div:last-child]:border-b-0"
          >
            <div v-for="entry in scope.row.entries" :key="entry.id" :title="entry.digest">
              {{ entry.digest }}
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="会计科目" min-width="230">
        <template #default="scope">
          <div
            class="[&>div]:min-h-28px [&>div]:overflow-hidden [&>div]:border-b [&>div]:border-[var(--el-border-color-lighter)] [&>div]:border-b-dashed [&>div]:leading-28px [&>div]:text-ellipsis [&>div]:whitespace-nowrap [&>div:last-child]:border-b-0"
          >
            <div v-for="entry in scope.row.entries" :key="entry.id" :title="entry.subjectName">
              {{ entry.subjectCode }} {{ entry.subjectName }}
              <span v-if="entry.auxiliaries?.length" class="text-[var(--el-text-color-secondary)]">
                / {{ entry.auxiliaries.map((item: any) => item.name).join('、') }}
              </span>
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="借方金额" width="135">
        <template #default="scope">
          <div
            class="[font-family:Arial,sans-serif] [font-variant-numeric:tabular-nums] [&>div]:min-h-28px [&>div]:overflow-hidden [&>div]:border-b [&>div]:border-[var(--el-border-color-lighter)] [&>div]:border-b-dashed [&>div]:leading-28px [&>div]:text-ellipsis [&>div]:whitespace-nowrap [&>div:last-child]:border-b-0"
          >
            <div v-for="entry in scope.row.entries" :key="entry.id">
              {{ formatFmsEntryAmount(entry.debitAmount) }}
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="贷方金额" width="135">
        <template #default="scope">
          <div
            class="[font-family:Arial,sans-serif] [font-variant-numeric:tabular-nums] [&>div]:min-h-28px [&>div]:overflow-hidden [&>div]:border-b [&>div]:border-[var(--el-border-color-lighter)] [&>div]:border-b-dashed [&>div]:leading-28px [&>div]:text-ellipsis [&>div]:whitespace-nowrap [&>div:last-child]:border-b-0"
          >
            <div v-for="entry in scope.row.entries" :key="entry.id">
              {{ formatFmsEntryAmount(entry.creditAmount) }}
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="制单人" prop="creatorUserName" width="100" />
      <ElTableColumn align="center" label="审核人" prop="reviewerUserName" width="100" />
      <ElTableColumn align="center" label="状态" width="90">
        <template #default="scope">
          <ElTag v-if="scope.row.closingGenerated" type="info">结账生成</ElTag>
          <ElTag
            v-else
            :type="scope.row.status === FMS_VOUCHER_STATUS.APPROVED ? 'success' : 'warning'"
          >
            {{ scope.row.status === FMS_VOUCHER_STATUS.APPROVED ? '已审核' : '待审核' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="250">
        <template #default="scope">
          <ElButton link type="primary" @click="openVoucher(scope.row)">
            {{ scope.row.closingGenerated || !fmsStore.isAccountSetWritable ? '查看' : '编辑' }}
          </ElButton>
          <ElButton
            v-if="
              fmsStore.isAccountSetWritable &&
              !scope.row.closingGenerated &&
              scope.row.status === FMS_VOUCHER_STATUS.PENDING_REVIEW
            "
            link
            type="primary"
            @click="handleReview(scope.row, FMS_VOUCHER_STATUS.APPROVED)"
            v-hasPermi="['fms:voucher:review']"
          >
            审核
          </ElButton>
          <ElButton
            v-else-if="fmsStore.isAccountSetWritable && !scope.row.closingGenerated"
            link
            type="primary"
            @click="handleReview(scope.row, FMS_VOUCHER_STATUS.PENDING_REVIEW)"
            v-hasPermi="['fms:voucher:review']"
          >
            反审核
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handlePrintVoucher(scope.row)"
            v-hasPermi="['fms:voucher:print']"
          >
            打印
          </ElButton>
          <ElButton
            v-if="
              fmsStore.isAccountSetWritable &&
              !scope.row.closingGenerated &&
              scope.row.status !== FMS_VOUCHER_STATUS.APPROVED
            "
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['fms:voucher:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 移动、导入、打印和整理凭证弹窗 -->
  <FmsVoucherMoveForm ref="moveFormRef" @success="handleRefresh" />
  <FmsVoucherImportForm ref="importFormRef" @success="handleRefresh" />
  <FmsVoucherPrintForm ref="printFormRef" />
  <FmsVoucherTidyForm ref="tidyFormRef" @success="handleRefresh" />
  <FmsVoucherAttachmentForm ref="attachmentFormRef" @success="handleRefresh" />
</template>
