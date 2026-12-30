<!-- TMS 回单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsReceiptPageReqVO, TmsReceiptRespVO } from '@/api/tms/transit/receipt'

import { cancelConfirmReceipt, exportReceipt, getReceiptPage } from '@/api/tms/transit/receipt'
import { DICT_TYPE, TmsReceiptStatusEnum, TmsTransportModeEnum } from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatCount } from '@/utils/number'
import { CustomerSelect } from '@/views/tms/md/customer/components'

import ReceiptAuditForm from './modules/audit-form.vue'
import ReceiptDetail from './modules/detail.vue'
import ReceiptUploadForm from './modules/upload-form.vue'

defineOptions({ name: 'TmsReceipt' })

const message = useMessage()

const loading = ref(true)
const list = ref<TmsReceiptRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsReceiptPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  orderNo: undefined,
  tripNo: undefined,
  customerId: undefined,
  status: undefined,
  lossOnly: undefined,
  signTime: undefined
})
const queryFormRef = ref<FormInstance>()
const activeStatus = ref('all')
const exportLoading = ref(false)
const uploadFormRef = ref<InstanceType<typeof ReceiptUploadForm>>()
const auditFormRef = ref<InstanceType<typeof ReceiptAuditForm>>()
const detailRef = ref<InstanceType<typeof ReceiptDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getReceiptPage(queryParams)
    list.value = data.list
    total.value = data.total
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
  handleQuery()
}

/** 切换状态页签 */
function handleTabChange() {
  queryParams.status = activeStatus.value === 'all' ? undefined : Number(activeStatus.value)
  handleQuery()
}

/** 上传回单 */
function handleUpload(id: number) {
  return uploadFormRef.value?.open(id)
}

/** 核收或驳回回单 */
function handleAudit(id: number, type: 'confirm' | 'reject') {
  return auditFormRef.value?.open(id, type)
}

/** 查看回单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 是否可以上传：待上传、已驳回 */
function canUpload(row: TmsReceiptRespVO) {
  return (
    row.status === TmsReceiptStatusEnum.PENDING_UPLOAD ||
    row.status === TmsReceiptStatusEnum.REJECTED
  )
}

/** 是否可以反核收：已放行，并且费用未入账 */
function canCancelConfirm(row: TmsReceiptRespVO) {
  const passed =
    row.status === TmsReceiptStatusEnum.AUDITED || row.status === TmsReceiptStatusEnum.EXEMPTED
  return passed && !row.billed
}

/** 反核收 */
async function handleCancelConfirm(row: TmsReceiptRespVO) {
  let reason = ''
  try {
    const { value } = await message.prompt(
      '反核收后回到待核收，大宗订单按本回单生成的应收会同时作废。请输入原因：',
      '反核收'
    )
    reason = value
  } catch {
    return
  }
  if (!reason) {
    message.warning('反核收原因不能为空')
    return
  }
  // 发起反核收
  await cancelConfirmReceipt({ id: row.id, reason })
  message.success('反核收成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出回单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportReceipt(queryParams)
    download.excel(data, '回单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="90px"
    >
      <ElFormItem label="订单号" prop="orderNo">
        <ElInput
          v-model="queryParams.orderNo"
          class="!w-240px"
          clearable
          placeholder="请输入订单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="派车单号" prop="tripNo">
        <ElInput
          v-model="queryParams.tripNo"
          class="!w-240px"
          clearable
          placeholder="请输入派车单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="货主" prop="customerId">
        <CustomerSelect v-model="queryParams.customerId" class="!w-240px" include-disabled />
      </ElFormItem>
      <ElFormItem label="仅看亏吨" prop="lossOnly">
        <ElSwitch
          v-model="queryParams.lossOnly"
          :inactive-value="undefined"
          @change="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="签收时间" prop="signTime">
        <ElDatePicker
          v-model="queryParams.signTime"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['tms:receipt:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeStatus" @tab-change="handleTabChange">
      <ElTabPane label="全部" name="all" />
      <ElTabPane
        v-for="dict in getIntDictOptions(DICT_TYPE.TMS_RECEIPT_STATUS)"
        :key="dict.value"
        :label="dict.label"
        :name="String(dict.value)"
      />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn label="订单号 / 派车单号" min-width="190">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">
            {{ row.orderNo }}
          </ElButton>
          <div class="text-12px text-gray-500">{{ row.tripNo }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="货主 / 司机" min-width="170">
        <template #default="{ row }">
          <div>{{ row.customerName }}</div>
          <div class="text-12px text-gray-500">{{ row.driverName }} · {{ row.vehicleNo }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="业务模式" prop="transportMode" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_TRANSPORT_MODE" :value="row.transportMode" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="装货 / 实收 / 磅差(吨)" min-width="190">
        <template #default="{ row }">
          <template v-if="row.receiveWeight !== undefined && row.receiveWeight !== null">
            <div>{{ formatCount(row.loadWeight) }} / {{ formatCount(row.receiveWeight) }}</div>
            <div
              :class="row.diffWeight < 0 ? 'text-[var(--el-color-danger)]' : 'text-gray-500'"
              class="text-12px"
            >
              磅差 {{ formatCount(row.diffWeight) }}
            </div>
          </template>
          <span v-else-if="row.transportMode === TmsTransportModeEnum.BULK" class="text-gray-500">
            待补磅单
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="签收" width="170">
        <template #default="{ row }">
          <div>{{ formatDateTime(row.signTime) }}</div>
          <div class="text-12px text-gray-500">{{ row.signerName }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="回单状态" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_RECEIPT_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="200">
        <template #default="{ row }">
          <ElButton
            v-if="canUpload(row)"
            v-hasPermi="['tms:receipt:upload']"
            link
            type="primary"
            @click="handleUpload(row.id)"
          >
            上传
          </ElButton>
          <ElButton
            v-if="row.status === TmsReceiptStatusEnum.PENDING_AUDIT"
            v-hasPermi="['tms:receipt:audit']"
            link
            type="primary"
            @click="handleAudit(row.id, 'confirm')"
          >
            核收
          </ElButton>
          <ElButton
            v-if="row.status === TmsReceiptStatusEnum.PENDING_AUDIT"
            v-hasPermi="['tms:receipt:audit']"
            link
            type="danger"
            @click="handleAudit(row.id, 'reject')"
          >
            驳回
          </ElButton>
          <ElButton
            v-if="canCancelConfirm(row)"
            v-hasPermi="['tms:receipt:cancel-confirm']"
            link
            type="warning"
            @click="handleCancelConfirm(row)"
          >
            反核收
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 上传回单 -->
  <ReceiptUploadForm ref="uploadFormRef" @success="handleRefresh" />
  <!-- 核收、驳回 -->
  <ReceiptAuditForm ref="auditFormRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <ReceiptDetail ref="detailRef" />
</template>
