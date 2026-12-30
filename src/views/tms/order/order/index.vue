<!-- TMS 运输订单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsOrderPageReqVO, TmsOrderRespVO } from '@/api/tms/order'

import {
  cancelOrder,
  deleteOrder,
  exportOrder,
  getOrderPage,
  getOrderStatusCount
} from '@/api/tms/order'
import {
  DICT_TYPE,
  TmsOrderSourceTypeEnum,
  TmsOrderStatusEnum,
  TmsSettlementStatusEnum
} from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatFenToYuan } from '@/utils/number'
import { CustomerSelect } from '@/views/tms/md/customer/components'
import { formatMeasure } from '@/views/tms/utils'

import { OrderDetail } from './components'
import OrderAcceptForm from './modules/accept-form.vue'
import OrderForm from './modules/form.vue'
import OrderImportForm from './modules/import-form.vue'

defineOptions({ name: 'TmsOrder' })

const message = useMessage()
const router = useRouter()

const loading = ref(true)
const list = ref<TmsOrderRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsOrderPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  orderNo: undefined,
  customerId: undefined,
  transportMode: undefined,
  status: undefined,
  settlementStatus: undefined,
  createTime: undefined
})
const queryFormRef = ref<FormInstance>()
const activeStatus = ref('all')
const statusCount = ref<Record<string, number>>({})
const selectedList = ref<TmsOrderRespVO[]>([])
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof OrderForm>>()
const acceptFormRef = ref<InstanceType<typeof OrderAcceptForm>>()
const importFormRef = ref<InstanceType<typeof OrderImportForm>>()
const detailRef = ref<InstanceType<typeof OrderDetail>>()
const totalCount = computed(() =>
  Object.values(statusCount.value).reduce((sum, count) => sum + Number(count), 0)
)

/** 刷新列表和各状态数量 */
async function handleRefresh() {
  loading.value = true
  try {
    const [data, count] = await Promise.all([
      getOrderPage(queryParams),
      getOrderStatusCount({ ...queryParams, status: undefined })
    ])
    list.value = data.list
    total.value = data.total
    statusCount.value = count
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

/** 新增或编辑运输订单，已开始派车的只能修改备注 */
function handleForm(id?: number, remarkOnly = false) {
  return formRef.value?.open(id, remarkOnly)
}

/** 受理运输订单 */
function handleAccept(id: number) {
  return acceptFormRef.value?.open(id)
}

/** 查看运输订单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 选中订单 */
function handleSelectionChange(rows: TmsOrderRespVO[]) {
  selectedList.value = rows
}

/** 是否可以推送调度：待调度、部分调度 */
function canDispatch(row: TmsOrderRespVO) {
  return (
    row.status === TmsOrderStatusEnum.PENDING_DISPATCH ||
    row.status === TmsOrderStatusEnum.PART_DISPATCHED
  )
}

/** 是否只能修改备注：已开始派车且未完结 */
function canUpdateRemark(row: TmsOrderRespVO) {
  return (
    row.status === TmsOrderStatusEnum.PART_DISPATCHED ||
    row.status === TmsOrderStatusEnum.DISPATCHED ||
    row.status === TmsOrderStatusEnum.IN_TRANSIT
  )
}

/** 是否可以取消：待受理、待调度 */
function canCancel(row: TmsOrderRespVO) {
  return (
    row.status === TmsOrderStatusEnum.PENDING_ACCEPT ||
    row.status === TmsOrderStatusEnum.PENDING_DISPATCH
  )
}

/** 携带订单跳转配载台，多个订单可以拼一车 */
function handleDispatch(rows: TmsOrderRespVO[]) {
  router.push({
    name: 'TmsDispatchWorkbench',
    query: { orderIds: rows.map((row) => row.id).join(',') }
  })
}

/** 配载进度的百分比 */
function getProgress(row: TmsOrderRespVO) {
  if (!row.plannedMeasure) {
    return 0
  }
  return Math.min(100, Math.round((row.dispatchedMeasure / row.plannedMeasure) * 100))
}

/** 取消运输订单，部分调度时为结清余量 */
async function handleCancel(row: TmsOrderRespVO) {
  const settle = row.status === TmsOrderStatusEnum.PART_DISPATCHED
  const planned = formatMeasure(row.plannedMeasure, row.measureType)
  const dispatched = formatMeasure(row.dispatchedMeasure, row.measureType)
  const tip = settle
    ? `计划量将从 ${planned} 调平为已派的 ${dispatched}，剩余部分不再派车。`
    : '取消后不可恢复，未入账的应收运费会同时作废。'
  let cancelReason = ''
  try {
    const { value } = await message.prompt(
      `${tip}请输入原因：`,
      `${settle ? '结清余量' : '取消订单'} ${row.no}`
    )
    cancelReason = value
  } catch {
    return
  }
  if (!cancelReason) {
    message.warning('原因不能为空')
    return
  }
  // 发起取消
  await cancelOrder({ id: row.id, cancelReason })
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 删除运输订单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteOrder(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导入运输订单 */
function handleImport() {
  importFormRef.value?.open()
}

/** 导出运输订单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportOrder(queryParams)
    download.excel(data, '运输订单.xls')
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
      <ElFormItem label="货主" prop="customerId">
        <CustomerSelect v-model="queryParams.customerId" class="!w-240px" include-disabled />
      </ElFormItem>
      <ElFormItem label="业务模式" prop="transportMode">
        <ElSelect
          v-model="queryParams.transportMode"
          class="!w-240px"
          clearable
          placeholder="请选择业务模式"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_TRANSPORT_MODE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="结算状态" prop="settlementStatus">
        <ElSelect
          v-model="queryParams.settlementStatus"
          class="!w-240px"
          clearable
          placeholder="请选择结算状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_SETTLEMENT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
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
        <ElButton v-hasPermi="['tms:order:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton
          v-hasPermi="['tms:trip:create']"
          :disabled="selectedList.length === 0"
          plain
          type="warning"
          @click="handleDispatch(selectedList)"
        >
          <Icon class="mr-5px" icon="ep:van" />
          批量推调度{{ selectedList.length ? `（${selectedList.length}）` : '' }}
        </ElButton>
        <ElButton v-hasPermi="['tms:order:import']" plain type="warning" @click="handleImport()">
          <Icon class="mr-5px" icon="ep:upload" />
          导入
        </ElButton>
        <ElButton
          v-hasPermi="['tms:order:export']"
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
      <ElTabPane :label="`全部（${totalCount}）`" name="all" />
      <ElTabPane
        v-for="dict in getIntDictOptions(DICT_TYPE.TMS_ORDER_STATUS)"
        :key="dict.value"
        :label="`${dict.label}（${statusCount[dict.value] ?? 0}）`"
        :name="String(dict.value)"
      />
    </ElTabs>
    <ElTable
      v-loading="loading"
      :data="list"
      :stripe="true"
      row-key="id"
      @selection-change="handleSelectionChange"
    >
      <ElTableColumn :selectable="canDispatch" type="selection" width="45" />
      <ElTableColumn label="订单号" min-width="190">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
          <div class="flex items-center gap-4px">
            <DictTag :type="DICT_TYPE.TMS_ORDER_SOURCE_TYPE" :value="row.sourceType" />
            <span class="text-12px text-gray-500">{{ row.sourceNo }}</span>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="货主 / 业务模式" min-width="180">
        <template #default="{ row }">
          <div>{{ row.customerName }}</div>
          <DictTag :type="DICT_TYPE.TMS_TRANSPORT_MODE" :value="row.transportMode" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="起止线路 / 要求" min-width="260">
        <template #default="{ row }">
          <div>{{ row.senderAreaName }} → {{ row.receiverAreaName }}</div>
          <div class="text-12px text-gray-500">
            <span v-if="row.requireVehicleType" class="mr-8px">
              {{ getDictLabel(DICT_TYPE.TMS_VEHICLE_TYPE, row.requireVehicleType) }}
            </span>
            <span v-if="row.requireDeliveryTime">
              要求 {{ formatDateTime(row.requireDeliveryTime) }} 送达
            </span>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="配载进度" width="230">
        <template #default="{ row }">
          <ElProgress :percentage="getProgress(row)" :stroke-width="8" />
          <div class="text-12px text-gray-500">
            已派 {{ formatMeasure(row.dispatchedMeasure, row.measureType) }} / 计划
            {{ formatMeasure(row.plannedMeasure, row.measureType) }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="执行 / 结算" width="120">
        <template #default="{ row }">
          <div class="flex flex-col items-center gap-4px">
            <DictTag :type="DICT_TYPE.TMS_ORDER_STATUS" :value="row.status" />
            <DictTag :type="DICT_TYPE.TMS_SETTLEMENT_STATUS" :value="row.settlementStatus" />
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="计划应收(元)" width="150">
        <template #default="{ row }">
          <div class="font-bold">{{ formatFenToYuan(row.receivableAmount) }}</div>
          <div class="text-12px text-gray-500">
            {{ getDictLabel(DICT_TYPE.TMS_SETTLEMENT_METHOD, row.settlementMethod) }}
            {{ row.priceAgreementId ? '· 协议价' : '· 人工议价' }}
          </div>
          <div
            v-if="row.settlementStatus !== TmsSettlementStatusEnum.NONE"
            class="text-12px text-[var(--el-color-warning)]"
          >
            已结算锁价
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="创建时间" prop="createTime" width="170">
        <template #default="{ row }">
          {{ formatDateTime(row.createTime) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="240">
        <template #default="{ row }">
          <ElButton
            v-if="row.status === TmsOrderStatusEnum.PENDING_ACCEPT"
            v-hasPermi="['tms:order:accept']"
            link
            type="primary"
            @click="handleAccept(row.id)"
          >
            受理
          </ElButton>
          <ElButton
            v-if="canDispatch(row)"
            v-hasPermi="['tms:trip:create']"
            link
            type="primary"
            @click="handleDispatch([row])"
          >
            推调度
          </ElButton>
          <ElButton
            v-if="canCancel(row)"
            v-hasPermi="['tms:order:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="canUpdateRemark(row)"
            v-hasPermi="['tms:order:update']"
            link
            type="primary"
            @click="handleForm(row.id, true)"
          >
            改备注
          </ElButton>
          <ElButton
            v-if="row.status === TmsOrderStatusEnum.PART_DISPATCHED"
            v-hasPermi="['tms:order:cancel']"
            link
            type="warning"
            @click="handleCancel(row)"
          >
            结清余量
          </ElButton>
          <ElButton
            v-if="canCancel(row)"
            v-hasPermi="['tms:order:cancel']"
            link
            type="warning"
            @click="handleCancel(row)"
          >
            取消
          </ElButton>
          <ElButton
            v-if="
              row.status === TmsOrderStatusEnum.PENDING_DISPATCH &&
              row.sourceType !== TmsOrderSourceTypeEnum.SHIPPER
            "
            v-hasPermi="['tms:order:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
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

  <!-- 表单弹窗 -->
  <OrderForm ref="formRef" @success="handleRefresh" />
  <!-- 受理弹窗 -->
  <OrderAcceptForm ref="acceptFormRef" @success="handleRefresh" />
  <!-- 导入弹窗 -->
  <OrderImportForm ref="importFormRef" @success="handleQuery" />
  <!-- 详情弹窗 -->
  <OrderDetail ref="detailRef" />
</template>
