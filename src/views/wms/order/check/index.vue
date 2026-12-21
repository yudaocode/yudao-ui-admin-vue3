<!-- 盘库单列表页 -->
<script lang="ts" setup>
import type { WmsCheckOrderPageReqVO, WmsCheckOrderRespVO } from '@/api/wms/order/check'
import type { WmsCheckOrderDetailRespVO } from '@/api/wms/order/check/detail'

import { deleteCheckOrder, exportCheckOrder, getCheckOrderPage } from '@/api/wms/order/check'
import { getCheckOrderDetailListByOrderId } from '@/api/wms/order/check/detail'
import {
  DICT_TYPE,
  OrderDeleteStatusList,
  OrderStatusEnum,
  OrderUpdateStatusList
} from '@/utils/constants'
import { formatYuan } from '@/utils'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatDateTime, defaultShortcuts } from '@/utils/date'
import { UserDialogSelect } from '@/views/system/user/components'
import { WarehouseSelect } from '@/views/wms/md/warehouse/components'
import {
  formatQuantity,
  getLossClass,
  PRICE_PRECISION,
  QUANTITY_PRECISION,
  roundPrice
} from '@/views/wms/utils'

import CheckOrderDetail from './modules/detail.vue'
import CheckOrderForm from './modules/form.vue'
import CheckOrderPrint from './modules/print.vue'

defineOptions({ name: 'WmsCheckOrder' })

const message = useMessage()
const { t } = useI18n()

type TableColumnKey = 'no' | 'status' | 'warehouse' | 'quantityAmount' | 'operateInfo' | 'remark'

const tableColumnOptions: Array<{ label: string; value: TableColumnKey }> = [
  { label: '单号', value: 'no' },
  { label: '盘库状态', value: 'status' },
  { label: '仓库', value: 'warehouse' },
  { label: '盈亏/金额', value: 'quantityAmount' },
  { label: '操作信息', value: 'operateInfo' },
  { label: '备注', value: 'remark' }
]
const checkedTableColumns = ref<TableColumnKey[]>([
  'no',
  'status',
  'warehouse',
  'quantityAmount',
  'operateInfo',
  'remark'
])

const loading = ref(true)
const list = ref<WmsCheckOrderRespVO[]>([])
const total = ref(0)

/** 获得默认的查询参数 */
function getDefaultQueryParams() {
  return {
    pageNo: 1,
    pageSize: 10,
    no: undefined as string | undefined,
    status: undefined as number | undefined,
    warehouseId: undefined as number | undefined,
    orderTime: undefined as string[] | undefined,
    totalQuantityMin: undefined as number | undefined,
    totalQuantityMax: undefined as number | undefined,
    totalPriceMin: undefined as number | undefined,
    totalPriceMax: undefined as number | undefined,
    actualPriceMin: undefined as number | undefined,
    actualPriceMax: undefined as number | undefined,
    creator: undefined as number | undefined,
    updater: undefined as number | undefined,
    createTime: undefined as string[] | undefined,
    updateTime: undefined as string[] | undefined
  }
}
const queryParams = reactive(getDefaultQueryParams())
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof CheckOrderForm>>()
const detailRef = ref<InstanceType<typeof CheckOrderDetail>>()
const printRef = ref<InstanceType<typeof CheckOrderPrint>>()
const detailMap = reactive<Record<number, WmsCheckOrderDetailRespVO[]>>({}) // 展开行的盘库单明细，按盘库单编号缓存

/** 判断表格列是否可见 */
function isTableColumnVisible(column: TableColumnKey) {
  return checkedTableColumns.value.includes(column)
}

/** 是否允许修改盘库单 */
function canUpdateCheckOrder(status?: number) {
  return status !== undefined && OrderUpdateStatusList.includes(status)
}

/** 是否允许删除盘库单 */
function canDeleteCheckOrder(status?: number) {
  return status !== undefined && OrderDeleteStatusList.includes(status)
}

/** 获得盘库单修改禁用提示 */
function getCheckOrderUpdateTip(status?: number) {
  if (status === OrderStatusEnum.FINISHED) {
    return '已盘库，无法修改'
  }
  if (status === OrderStatusEnum.CANCELED) {
    return '已作废，无法修改'
  }
  return '当前状态无法修改'
}

/** 获得盘库单删除禁用提示 */
function getCheckOrderDeleteTip(status?: number) {
  if (status === OrderStatusEnum.FINISHED) {
    return '已盘库，无法删除'
  }
  return '当前状态无法删除'
}

/** 计算盘库单盈亏金额 */
function getDifferencePrice(row: WmsCheckOrderRespVO) {
  return roundPrice(Number(row.actualPrice || 0) - Number(row.totalPrice || 0))
}

/** 计算明细盈亏数量 */
function getDetailDifferenceQuantity(detail: WmsCheckOrderDetailRespVO) {
  return Number(detail.checkQuantity || 0) - Number(detail.quantity || 0)
}

/** 计算明细实际金额 */
function getDetailActualPrice(detail: WmsCheckOrderDetailRespVO) {
  if (
    detail.checkQuantity === undefined ||
    detail.checkQuantity === null ||
    detail.price === undefined ||
    detail.price === null
  ) {
    return undefined
  }
  return roundPrice(Number(detail.checkQuantity) * Number(detail.price))
}

/** 计算明细盈亏金额 */
function getDetailDifferencePrice(detail: WmsCheckOrderDetailRespVO) {
  if (detail.price === undefined || detail.price === null) {
    return undefined
  }
  return roundPrice(getDetailDifferenceQuantity(detail) * Number(detail.price))
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCheckOrderPage(queryParams as WmsCheckOrderPageReqVO)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  Object.assign(queryParams, getDefaultQueryParams())
  await handleQuery()
}

/** 展开明细 */
async function handleExpandChange(
  row: WmsCheckOrderRespVO,
  expandedRows: WmsCheckOrderRespVO[] | boolean
) {
  const expanded = Array.isArray(expandedRows)
    ? expandedRows.some((item) => item.id === row.id)
    : expandedRows
  if (!row.id || !expanded) {
    return
  }
  delete detailMap[row.id]
  detailMap[row.id] = await getCheckOrderDetailListByOrderId(row.id)
}

/** 新增或编辑盘库单 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看盘库单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 打印盘库单 */
function handlePrint(id: number) {
  printRef.value?.print(id)
}

/** 删除盘库单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCheckOrder(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出盘库单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportCheckOrder(queryParams as WmsCheckOrderPageReqVO)
    download.excel(data, '盘库单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【单据】盘库" url="https://doc.iocoder.cn/wms/order/check/" />

  <ContentWrap>
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="80px"
    >
      <ElFormItem label="盘库单号" prop="no">
        <ElInput
          v-model="queryParams.no"
          class="!w-240px"
          clearable
          placeholder="请输入盘库单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="单据状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择单据状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.WMS_ORDER_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="仓库" prop="warehouseId">
        <WarehouseSelect v-model="queryParams.warehouseId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="单据日期" prop="orderTime">
        <ElDatePicker
          v-model="queryParams.orderTime"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem label="盈亏数量" prop="totalQuantityMin">
        <div class="flex w-240px items-center gap-8px">
          <ElInputNumber
            v-model="queryParams.totalQuantityMin"
            :controls="false"
            :precision="QUANTITY_PRECISION"
            class="!w-105px"
            placeholder="最小值"
          />
          <span>至</span>
          <ElInputNumber
            v-model="queryParams.totalQuantityMax"
            :controls="false"
            :precision="QUANTITY_PRECISION"
            class="!w-105px"
            placeholder="最大值"
          />
        </div>
      </ElFormItem>
      <ElFormItem label="总金额" prop="totalPriceMin">
        <div class="flex w-240px items-center gap-8px">
          <ElInputNumber
            v-model="queryParams.totalPriceMin"
            :controls="false"
            :min="0"
            :precision="PRICE_PRECISION"
            class="!w-105px"
            placeholder="最小值"
          />
          <span>至</span>
          <ElInputNumber
            v-model="queryParams.totalPriceMax"
            :controls="false"
            :min="0"
            :precision="PRICE_PRECISION"
            class="!w-105px"
            placeholder="最大值"
          />
        </div>
      </ElFormItem>
      <ElFormItem label="实际金额" prop="actualPriceMin">
        <div class="flex w-240px items-center gap-8px">
          <ElInputNumber
            v-model="queryParams.actualPriceMin"
            :controls="false"
            :min="0"
            :precision="PRICE_PRECISION"
            class="!w-105px"
            placeholder="最小值"
          />
          <span>至</span>
          <ElInputNumber
            v-model="queryParams.actualPriceMax"
            :controls="false"
            :min="0"
            :precision="PRICE_PRECISION"
            class="!w-105px"
            placeholder="最大值"
          />
        </div>
      </ElFormItem>
      <ElFormItem label="创建用户" prop="creator">
        <UserDialogSelect
          v-model="queryParams.creator"
          class="!w-240px"
          placeholder="请选择创建用户"
        />
      </ElFormItem>
      <ElFormItem label="更新用户" prop="updater">
        <UserDialogSelect
          v-model="queryParams.updater"
          class="!w-240px"
          placeholder="请选择更新用户"
        />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
          end-placeholder="结束时间"
          start-placeholder="开始时间"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem label="更新时间" prop="updateTime">
        <ElDatePicker
          v-model="queryParams.updateTime"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
          end-placeholder="结束时间"
          start-placeholder="开始时间"
          type="datetimerange"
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
        <ElPopover popper-class="!p-12px" trigger="click" width="520">
          <template #reference>
            <ElButton>
              <Icon class="mr-5px" icon="ep:setting" />
              表格设置
            </ElButton>
          </template>
          <ElCheckboxGroup
            v-model="checkedTableColumns"
            class="grid grid-cols-3 gap-y-14px rounded bg-[var(--el-fill-color-light)] p-16px"
          >
            <ElCheckbox
              v-for="column in tableColumnOptions"
              :key="column.value"
              class="!h-28px !mr-0 [&_.el-checkbox__label]:font-600 [&_.el-checkbox__label]:text-16px"
              :label="column.value"
            >
              {{ column.label }}
            </ElCheckbox>
          </ElCheckboxGroup>
        </ElPopover>
        <ElButton
          v-hasPermi="['wms:check-order:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton
          v-hasPermi="['wms:check-order:export']"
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
    <ElTable
      v-loading="loading"
      cell-class-name="!align-top"
      :data="list"
      :show-overflow-tooltip="true"
      border
      @expand-change="handleExpandChange"
    >
      <ElTableColumn type="expand" width="48">
        <template #default="scope">
          <ElTable :data="detailMap[scope.row.id] || []" border>
            <ElTableColumn label="商品信息" min-width="220">
              <template #default="detailScope">
                <div>{{ detailScope.row.itemName }}</div>
                <div v-if="detailScope.row.itemCode" class="text-12px text-gray-500">
                  商品编号：{{ detailScope.row.itemCode }}
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn label="规格信息" min-width="220">
              <template #default="detailScope">
                <div>{{ detailScope.row.skuName }}</div>
                <div v-if="detailScope.row.skuCode" class="text-12px text-gray-500">
                  规格编号：{{ detailScope.row.skuCode }}
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="账面数量" width="120">
              <template #default="detailScope">
                {{ formatQuantity(detailScope.row.quantity) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="实盘数量" width="120">
              <template #default="detailScope">
                {{ formatQuantity(detailScope.row.checkQuantity) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="单价(元)" width="120">
              <template #default="detailScope">
                {{ formatYuan(detailScope.row.price) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="实际金额(元)" width="140">
              <template #default="detailScope">
                {{ formatYuan(getDetailActualPrice(detailScope.row)) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="盈亏数量" width="120">
              <template #default="detailScope">
                <span :class="getLossClass(getDetailDifferenceQuantity(detailScope.row))">
                  {{ formatQuantity(getDetailDifferenceQuantity(detailScope.row)) }}
                </span>
              </template>
            </ElTableColumn>
            <ElTableColumn align="right" label="实际盈亏金额(元)" width="160">
              <template #default="detailScope">
                <span :class="getLossClass(getDetailDifferencePrice(detailScope.row))">
                  {{ formatYuan(getDetailDifferencePrice(detailScope.row)) }}
                </span>
              </template>
            </ElTableColumn>
          </ElTable>
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="isTableColumnVisible('no')" fixed="left" label="单号" width="210">
        <template #default="scope">
          单号：
          <ElButton link type="primary" @click="handleDetail(scope.row.id)">
            {{ scope.row.no }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-if="isTableColumnVisible('status')"
        align="center"
        fixed="left"
        label="盘库状态"
        width="110"
      >
        <template #default="scope">
          <DictTag :type="DICT_TYPE.WMS_ORDER_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="isTableColumnVisible('warehouse')" label="仓库" min-width="180">
        <template #default="scope">{{ scope.row.warehouseName }}</template>
      </ElTableColumn>
      <ElTableColumn
        v-if="isTableColumnVisible('quantityAmount')"
        label="盈亏/金额(元)"
        min-width="200"
      >
        <template #default="scope">
          <div class="flex items-center justify-between">
            <span>盈亏数：</span>
            <span :class="getLossClass(scope.row.totalQuantity)">
              {{ formatQuantity(scope.row.totalQuantity) }}
            </span>
          </div>
          <div class="flex items-center justify-between">
            <span>总金额：</span>
            <span>{{ formatYuan(scope.row.totalPrice) }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span>实际金额：</span>
            <span>{{ formatYuan(scope.row.actualPrice) }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span>盈亏金额：</span>
            <span :class="getLossClass(getDifferencePrice(scope.row))">
              {{ formatYuan(getDifferencePrice(scope.row)) }}
            </span>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="isTableColumnVisible('operateInfo')" label="操作信息" min-width="280">
        <template #default="scope">
          <div>
            创建：{{ formatDateTime(scope.row.createTime, '-') }} /
            {{ scope.row.creatorName || scope.row.creator }}
          </div>
          <div>
            更新：{{ formatDateTime(scope.row.updateTime, '-') }} /
            {{ scope.row.updaterName || scope.row.updater }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn
        v-if="isTableColumnVisible('remark')"
        label="备注"
        min-width="160"
        prop="remark"
      />
      <ElTableColumn align="center" fixed="right" label="操作" width="150">
        <template #default="scope">
          <ElTooltip
            :content="getCheckOrderUpdateTip(scope.row.status)"
            :disabled="canUpdateCheckOrder(scope.row.status)"
            placement="top"
          >
            <span>
              <ElButton
                v-hasPermi="['wms:check-order:update']"
                :disabled="!canUpdateCheckOrder(scope.row.status)"
                link
                type="primary"
                @click="handleForm(scope.row.id)"
              >
                修改
              </ElButton>
            </span>
          </ElTooltip>
          <ElTooltip
            :content="getCheckOrderDeleteTip(scope.row.status)"
            :disabled="canDeleteCheckOrder(scope.row.status)"
            placement="top"
          >
            <span>
              <ElButton
                v-hasPermi="['wms:check-order:delete']"
                :disabled="!canDeleteCheckOrder(scope.row.status)"
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
              >
                删除
              </ElButton>
            </span>
          </ElTooltip>
          <ElButton
            v-hasPermi="['wms:check-order:query']"
            link
            type="primary"
            @click="handlePrint(scope.row.id)"
          >
            打印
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
  <CheckOrderForm ref="formRef" @success="handleRefresh" />
  <CheckOrderDetail ref="detailRef" />
  <CheckOrderPrint ref="printRef" />
</template>
