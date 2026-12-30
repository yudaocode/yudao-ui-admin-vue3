<!-- TMS 派车单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsTripPageReqVO, TmsTripRespVO } from '@/api/tms/dispatch/trip'

import { cancelTrip, exportTrip, getTripPage } from '@/api/tms/dispatch/trip'
import { DICT_TYPE, TmsFeeDirectionEnum, TmsTripStatusEnum } from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatCount, formatFenToYuan } from '@/utils/number'
import { checkPermi } from '@/utils/permission'
import { FeeForm } from '@/views/tms/finance/fee/components'
import { CarrierSelect } from '@/views/tms/md/carrier/components'
import { DriverSelect } from '@/views/tms/md/driver/components'

import TripDepartForm from './modules/depart-form.vue'
import TripDetail from './modules/detail.vue'
import TripForm from './modules/form.vue'
import TripLoadedForm from './modules/loaded-form.vue'
import TripReassignForm from './modules/reassign-form.vue'

defineOptions({ name: 'TmsTrip' })

const message = useMessage()
const router = useRouter()

const loading = ref(true)
const list = ref<TmsTripRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsTripPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  orderNo: undefined,
  vehicleNo: undefined,
  driverId: undefined,
  carrierId: undefined,
  selfOperated: undefined,
  status: undefined,
  planDepartTime: undefined
})
const queryFormRef = ref<FormInstance>()
const activeStatus = ref('all')
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof TripForm>>()
const departFormRef = ref<InstanceType<typeof TripDepartForm>>()
const reassignFormRef = ref<InstanceType<typeof TripReassignForm>>()
const loadedFormRef = ref<InstanceType<typeof TripLoadedForm>>()
const feeFormRef = ref<InstanceType<typeof FeeForm>>()
const detailRef = ref<InstanceType<typeof TripDetail>>()
const costVisible = computed(() => checkPermi(['tms:trip:query-cost']))

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTripPage(queryParams)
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

/** 编辑派车单 */
function handleForm(id: number) {
  return formRef.value?.open(id)
}

/** 确认发车 */
function handleDepart(row: TmsTripRespVO) {
  return departFormRef.value?.open(row)
}

/** 改派车辆或司机 */
function handleReassign(id: number) {
  return reassignFormRef.value?.open(id)
}

/** 修正实装量 */
function handleLoaded(id: number) {
  return loadedFormRef.value?.open(id)
}

/** 录入本车次的应付费用 */
function handleFee(row: TmsTripRespVO) {
  return feeFormRef.value?.open(TmsFeeDirectionEnum.PAYABLE, undefined, row)
}

/** 查看派车单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 车次的发车时间，未发车时为计划时间 */
function formatDepartTime(row: TmsTripRespVO) {
  return row.departTime
    ? `发车 ${formatDateTime(row.departTime)}`
    : `计划 ${formatDateTime(row.planDepartTime)}`
}

/** 是否待发车 */
function isPending(row: TmsTripRespVO) {
  return row.status === TmsTripStatusEnum.PENDING_DEPART
}

/** 是否运输中 */
function isRunning(row: TmsTripRespVO) {
  return row.status === TmsTripStatusEnum.RUNNING
}

/** 作废派车单 */
async function handleCancel(row: TmsTripRespVO) {
  const costTip = row.sharedCost
    ? `，未入账的共享应付 ${formatFenToYuan(row.sharedCost)} 元同时作废`
    : ''
  let reason = ''
  try {
    const { value } = await message.prompt(
      `作废后不可恢复，${row.orderCount} 票订单的已派量会回补${costTip}。请输入作废原因：`,
      `作废派车单 ${row.no}`
    )
    reason = value
  } catch {
    return
  }
  if (!reason) {
    message.warning('作废原因不能为空')
    return
  }
  // 发起作废
  await cancelTrip({ id: row.id, reason })
  message.success('作废成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出派车单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportTrip(queryParams)
    download.excel(data, '派车单.xls')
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
      <ElFormItem label="派车单号" prop="no">
        <ElInput
          v-model="queryParams.no"
          class="!w-240px"
          clearable
          placeholder="请输入派车单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="订单号" prop="orderNo">
        <ElInput
          v-model="queryParams.orderNo"
          class="!w-240px"
          clearable
          placeholder="请输入订单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="主车车牌" prop="vehicleNo">
        <ElInput
          v-model="queryParams.vehicleNo"
          class="!w-240px"
          clearable
          placeholder="请输入主车车牌"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="司机" prop="driverId">
        <DriverSelect v-model="queryParams.driverId" class="!w-240px" include-disabled />
      </ElFormItem>
      <ElFormItem label="承运商" prop="carrierId">
        <CarrierSelect v-model="queryParams.carrierId" class="!w-240px" include-disabled />
      </ElFormItem>
      <ElFormItem label="仅看自营" prop="selfOperated">
        <ElSwitch
          v-model="queryParams.selfOperated"
          :inactive-value="undefined"
          @change="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="计划发车" prop="planDepartTime">
        <ElDatePicker
          v-model="queryParams.planDepartTime"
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
          v-hasPermi="['tms:trip:create']"
          plain
          type="primary"
          @click="router.push({ name: 'TmsDispatchWorkbench' })"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          去配载台建单
        </ElButton>
        <ElButton
          v-hasPermi="['tms:trip:export']"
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
        v-for="dict in getIntDictOptions(DICT_TYPE.TMS_TRIP_STATUS)"
        :key="dict.value"
        :label="dict.label"
        :name="String(dict.value)"
      />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn label="派车单号" min-width="180">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
          <div class="text-12px text-gray-500">{{ formatDepartTime(row) }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_TRIP_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="车辆 / 司机" min-width="180">
        <template #default="{ row }">
          <div>{{ row.vehicleNo }}{{ row.trailerNo ? ` + ${row.trailerNo}` : '' }}</div>
          <div class="text-12px text-gray-500">{{ row.driverName }} {{ row.driverMobile }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="承运商" min-width="150">
        <template #default="{ row }">{{ row.carrierName || '自营' }}</template>
      </ElTableColumn>
      <ElTableColumn label="路线" min-width="220">
        <template #default="{ row }">
          <div>{{ row.routeSummary }}</div>
          <div class="text-12px text-gray-500">{{ row.orderCount }} 票</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="装重 / 站点" width="130">
        <template #default="{ row }">
          <div>{{ formatCount(row.totalWeight) }} 吨</div>
          <div class="text-12px text-gray-500">
            站点 {{ row.finishedStopCount }} / {{ row.stopCount }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="costVisible" align="right" label="共享应付(元)" width="140">
        <template #default="{ row }">
          {{ formatFenToYuan(row.sharedCost) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="285">
        <template #default="{ row }">
          <ElButton
            v-if="isPending(row)"
            v-hasPermi="['tms:trip:depart']"
            link
            type="primary"
            @click="handleDepart(row)"
          >
            发车
          </ElButton>
          <ElButton
            v-if="isPending(row)"
            v-hasPermi="['tms:trip:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="isPending(row) || isRunning(row)"
            v-hasPermi="['tms:trip:reassign']"
            link
            type="primary"
            @click="handleReassign(row.id)"
          >
            改派
          </ElButton>
          <ElButton
            v-if="isRunning(row) || row.status === TmsTripStatusEnum.FINISHED"
            v-hasPermi="['tms:trip:update-loaded']"
            link
            type="primary"
            @click="handleLoaded(row.id)"
          >
            修正实装
          </ElButton>
          <ElButton
            v-if="row.status !== TmsTripStatusEnum.CANCELED"
            v-hasPermi="['tms:fee:create']"
            link
            type="primary"
            @click="handleFee(row)"
          >
            记应付
          </ElButton>
          <ElButton
            v-if="isPending(row) || isRunning(row)"
            v-hasPermi="['tms:trip:cancel']"
            link
            type="danger"
            @click="handleCancel(row)"
          >
            作废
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

  <!-- 编辑配载 -->
  <TripForm ref="formRef" @success="handleRefresh" />
  <!-- 发车 -->
  <TripDepartForm ref="departFormRef" @success="handleRefresh" />
  <!-- 改派 -->
  <TripReassignForm ref="reassignFormRef" @success="handleRefresh" />
  <!-- 修正实装量 -->
  <TripLoadedForm ref="loadedFormRef" @success="handleRefresh" />
  <!-- 记共享应付 -->
  <FeeForm ref="feeFormRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <TripDetail ref="detailRef" @change="handleRefresh" />
</template>
