<!-- TMS 调度配载台 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { DispatchBasketItem } from './types'
import type {
  TmsDispatchOrderPageReqVO,
  TmsDispatchOrderRespVO
} from '@/api/tms/dispatch/workbench'

import { getDispatchOrderPage } from '@/api/tms/dispatch/workbench'
import { DICT_TYPE, TmsOrderStatusEnum } from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { parseId } from '@/utils'
import { formatCount } from '@/utils/number'
import { AreaCascader } from '@/views/system/area/components'
import { CustomerSelect } from '@/views/tms/md/customer/components'
import { OrderDetail } from '@/views/tms/order/order/components'
import { formatMeasure, getMeasurePrecision, getMeasureUnit } from '@/views/tms/utils'

import { buildLoaded } from '../utils'
import WorkbenchCreateForm from './modules/create-form.vue'

defineOptions({ name: 'TmsDispatchWorkbench' })

const route = useRoute()

const loading = ref(true)
const list = ref<TmsDispatchOrderRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsDispatchOrderPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  orderNo: undefined,
  customerId: undefined,
  transportMode: undefined,
  senderAreaId: undefined,
  receiverAreaId: undefined,
  requirePickupTime: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const selectedList = ref<TmsDispatchOrderRespVO[]>([])
const basket = ref<DispatchBasketItem[]>([]) // 配载篮
const createFormRef = ref<InstanceType<typeof WorkbenchCreateForm>>()
const detailRef = ref<InstanceType<typeof OrderDetail>>()
const statusOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.TMS_ORDER_STATUS).filter(
    (dict) =>
      dict.value === TmsOrderStatusEnum.PENDING_DISPATCH ||
      dict.value === TmsOrderStatusEnum.PART_DISPATCHED
  )
)
const summary = computed(() => ({
  weight: basket.value.reduce((sum, item) => sum + (item.loadedWeight || 0), 0),
  volume: basket.value.reduce((sum, item) => sum + (item.loadedVolume || 0), 0),
  count: basket.value.reduce((sum, item) => sum + (item.loadedCount || 0), 0)
}))

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDispatchOrderPage(queryParams)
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

/** 是否已在配载篮 */
function isInBasket(id: number) {
  return basket.value.some((item) => item.order.id === id)
}

/** 加入配载篮，默认装完剩余量 */
function handleAdd(rows: TmsDispatchOrderRespVO[]) {
  for (const order of rows) {
    if (!isInBasket(order.id)) {
      basket.value.push({
        order,
        loadedMeasure: order.remainingMeasure,
        ...buildLoaded(order, order.remainingMeasure)
      })
    }
  }
}

/** 主计量变化时，按比例换算辅助计量 */
function handleMeasureChange(item: DispatchBasketItem) {
  Object.assign(item, buildLoaded(item.order, item.loadedMeasure || 0))
}

/** 按配载篮生成派车单 */
function handleCreate() {
  return createFormRef.value?.open(basket.value)
}

/** 查看运输订单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 派车成功：清空配载篮并刷新 */
function handleSuccess() {
  basket.value = []
  handleRefresh()
}

/** 从运输订单页带入订单 */
async function loadRouteOrders() {
  if (route.name !== 'TmsDispatchWorkbench') {
    return
  }
  const ids = String(route.query.orderIds || '')
    .split(',')
    .map((orderId) => parseId(orderId))
    .filter((id) => id !== undefined)
  if (!ids.length) {
    return
  }
  const data = await getDispatchOrderPage({
    pageNo: 1,
    pageSize: 100,
    ids
  })
  basket.value = []
  handleAdd(data.list)
}

watch(() => route.query.orderIds, loadRouteOrders)

/** 初始化 */
onMounted(async () => {
  await Promise.all([handleRefresh(), loadRouteOrders()])
})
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
      <ElFormItem label="始发地" prop="senderAreaId">
        <AreaCascader v-model="queryParams.senderAreaId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="目的地" prop="receiverAreaId">
        <AreaCascader v-model="queryParams.receiverAreaId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="订单状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择订单状态"
        >
          <ElOption
            v-for="dict in statusOptions"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="要求提货" prop="requirePickupTime">
        <ElDatePicker
          v-model="queryParams.requirePickupTime"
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
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ElRow :gutter="16">
    <!-- 左侧：待派订单池 -->
    <ElCol :lg="16" :span="24">
      <ContentWrap>
        <div class="mb-12px flex items-center justify-between">
          <span class="font-bold">待派订单池（只显示有剩余可派量的订单）</span>
          <ElButton
            :disabled="selectedList.length === 0"
            plain
            type="primary"
            @click="handleAdd(selectedList)"
          >
            <Icon class="mr-5px" icon="ep:plus" />
            批量加入配载篮
          </ElButton>
        </div>
        <ElTable
          v-loading="loading"
          :data="list"
          row-key="id"
          @selection-change="(rows: TmsDispatchOrderRespVO[]) => (selectedList = rows)"
        >
          <ElTableColumn
            :selectable="(row: TmsDispatchOrderRespVO) => !isInBasket(row.id)"
            type="selection"
            width="45"
          />
          <ElTableColumn label="订单号 / 货主" min-width="190">
            <template #default="{ row }">
              <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
              <div class="flex items-center gap-4px text-12px">
                <DictTag :type="DICT_TYPE.TMS_TRANSPORT_MODE" :value="row.transportMode" />
                {{ row.customerName }}
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn label="装货地 → 卸货地" min-width="220">
            <template #default="{ row }">
              <div>{{ row.senderAreaName }} → {{ row.receiverAreaName }}</div>
              <div v-if="row.requireDeliveryTime" class="text-12px text-gray-500">
                要求 {{ formatDateTime(row.requireDeliveryTime) }} 送达
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="计划 / 已派" width="140">
            <template #default="{ row }">
              {{ formatMeasure(row.plannedMeasure, row.measureType) }}
              <div class="text-12px text-gray-500">
                {{ formatMeasure(row.dispatchedMeasure, row.measureType) }}
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn align="right" label="剩余可派" width="120">
            <template #default="{ row }">
              <span class="text-[var(--el-color-warning)] font-bold">
                {{ formatMeasure(row.remainingMeasure, row.measureType) }}
              </span>
            </template>
          </ElTableColumn>
          <ElTableColumn align="center" fixed="right" label="操作" width="100">
            <template #default="{ row }">
              <span v-if="isInBasket(row.id)" class="text-12px text-gray-500">已在篮中</span>
              <ElButton v-else link type="primary" @click="handleAdd([row])">加入</ElButton>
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
    </ElCol>

    <!-- 右侧：配载篮 -->
    <ElCol :lg="8" :span="24">
      <ContentWrap>
        <div class="mb-12px flex items-center justify-between">
          <span class="font-bold">配载篮（已选 {{ basket.length }} 单）</span>
          <ElButton :disabled="basket.length === 0" link type="danger" @click="basket = []">
            清空
          </ElButton>
        </div>
        <ElEmpty v-if="basket.length === 0" :image-size="80" description="从左侧加入订单" />
        <div
          v-for="(item, index) in basket"
          :key="item.order.id"
          class="mb-8px border rounded-4px border-solid p-12px"
        >
          <div class="flex items-center justify-between">
            <span class="font-bold">{{ item.order.no }}</span>
            <ElButton link type="danger" @click="basket.splice(index, 1)">移除</ElButton>
          </div>
          <div class="mb-8px text-12px text-gray-500">
            {{ item.order.customerName }} · {{ item.order.senderAreaName }} →
            {{ item.order.receiverAreaName }}（剩余
            {{ formatMeasure(item.order.remainingMeasure, item.order.measureType) }}）
          </div>
          <div class="flex items-center gap-8px text-12px">
            <span>本车实装</span>
            <ElInputNumber
              v-model="item.loadedMeasure"
              :controls="false"
              :max="item.order.remainingMeasure"
              :min="0"
              :precision="getMeasurePrecision(item.order.measureType)"
              class="!w-100px"
              size="small"
              @change="handleMeasureChange(item)"
            />
            <span>{{ getMeasureUnit(item.order.measureType) }}</span>
            <span class="text-gray-500">
              {{ formatCount(item.loadedWeight) }} 吨 · {{ formatCount(item.loadedVolume) }} 方 ·
              {{ item.loadedCount || 0 }} 件
            </span>
          </div>
        </div>
        <template v-if="basket.length">
          <ElDivider />
          <div class="mb-12px font-bold">
            合计：{{ summary.count }} 件 · {{ formatCount(summary.weight) }} 吨 ·
            {{ formatCount(summary.volume) }} 方
          </div>
          <ElButton
            v-hasPermi="['tms:trip:create']"
            class="w-1/1"
            type="primary"
            @click="handleCreate()"
          >
            下一步：选车、排站、确认派单
          </ElButton>
        </template>
      </ContentWrap>
    </ElCol>
  </ElRow>

  <!-- 新建派车单 -->
  <WorkbenchCreateForm ref="createFormRef" @success="handleSuccess" />
  <!-- 订单详情 -->
  <OrderDetail ref="detailRef" />
</template>
