<!-- 货主端托运订单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ShipperPortalOrderPageReqVO,
  ShipperPortalOrderPageRespVO
} from '@/api/tms/portal/shipper/order'

import { cancelOrder, getOrderPage } from '@/api/tms/portal/shipper/order'
import { DICT_TYPE, TmsOrderStatusEnum } from '@/utils/constants'
import { DEFAULT_TIME_RANGE, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { formatCount } from '@/utils/number'

import PortalOrderDetail from './modules/detail.vue'
import PortalOrderForm from './modules/form.vue'

defineOptions({ name: 'TmsShipperPortalOrder' })

const message = useMessage()
const router = useRouter()

const loading = ref(true)
const list = ref<ShipperPortalOrderPageRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ShipperPortalOrderPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  keyword: undefined,
  consigneeName: undefined,
  statuses: undefined,
  createTime: undefined
})
const queryFormRef = ref<FormInstance>()
const activeStatus = ref('all')
const formRef = ref<InstanceType<typeof PortalOrderForm>>()
const detailRef = ref<InstanceType<typeof PortalOrderDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOrderPage(queryParams)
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
  queryParams.statuses = activeStatus.value === 'all' ? undefined : [Number(activeStatus.value)]
  handleQuery()
}

/** 新增或编辑托运订单 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 查看托运订单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 取消订单，只有待受理时可以取消 */
async function handleCancel(id: number) {
  let reason = ''
  try {
    const { value } = await message.prompt('请输入取消原因', '取消订单')
    reason = value
  } catch {
    return
  }
  if (!reason) {
    message.warning('取消原因不能为空')
    return
  }
  // 发起取消
  await cancelOrder({ id, reason })
  message.success('取消成功')
  // 刷新列表
  await handleRefresh()
}

/** 跳转到轨迹与回单 */
function handleTransit(orderNo: string) {
  router.push({ name: 'TmsShipperPortalTransit', query: { keyword: orderNo } })
}

/** 是否可以查看轨迹：部分调度时，可能已有批次发车 */
function canTrack(row: ShipperPortalOrderPageRespVO) {
  return (
    row.status === TmsOrderStatusEnum.PART_DISPATCHED ||
    row.status === TmsOrderStatusEnum.IN_TRANSIT ||
    row.status === TmsOrderStatusEnum.SIGNED
  )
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
      <ElFormItem label="订单/委托号" prop="keyword">
        <ElInput
          v-model="queryParams.keyword"
          class="!w-240px"
          clearable
          placeholder="请输入订单/委托号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="收货方" prop="consigneeName">
        <ElInput
          v-model="queryParams.consigneeName"
          class="!w-240px"
          clearable
          placeholder="请输入收货方"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="下单时间" prop="createTime">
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
        <ElButton
          v-hasPermi="['tms:portal-shipper-order:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          自助下单
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeStatus" @tab-change="handleTabChange">
      <ElTabPane label="全部" name="all" />
      <ElTabPane
        v-for="dict in getIntDictOptions(DICT_TYPE.TMS_ORDER_STATUS)"
        :key="dict.value"
        :label="dict.label"
        :name="String(dict.value)"
      />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn label="订单号 / 委托单号" min-width="190">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">
            {{ row.orderNo }}
          </ElButton>
          <div class="text-12px text-gray-500">{{ row.customerOrderNo }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="起止城市" min-width="180">
        <template #default="{ row }"> {{ row.originCity }} → {{ row.destinationCity }} </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="收货方" prop="consigneeName" min-width="150" />
      <ElTableColumn label="货物" min-width="200">
        <template #default="{ row }">
          <div>{{ row.goodsName }}</div>
          <div class="text-12px text-gray-500">
            {{ row.totalCount }} 件 · {{ formatCount(row.totalWeight) }} 吨 ·
            {{ formatCount(row.totalVolume) }} 方
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_ORDER_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="下单时间" prop="createTime" width="170">
        <template #default="{ row }">
          {{ formatDateTime(row.createTime) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="160">
        <template #default="{ row }">
          <template v-if="row.status === TmsOrderStatusEnum.PENDING_ACCEPT">
            <ElButton
              v-hasPermi="['tms:portal-shipper-order:update']"
              link
              type="primary"
              @click="handleForm(row.id)"
            >
              修改
            </ElButton>
            <ElButton
              v-hasPermi="['tms:portal-shipper-order:cancel']"
              link
              type="danger"
              @click="handleCancel(row.id)"
            >
              取消
            </ElButton>
          </template>
          <ElButton
            v-if="canTrack(row)"
            v-hasPermi="['tms:portal-shipper-transit:query']"
            link
            type="primary"
            @click="handleTransit(row.orderNo)"
          >
            查轨迹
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

  <!-- 自助下单 -->
  <PortalOrderForm ref="formRef" @success="handleRefresh" />
  <!-- 订单详情 -->
  <PortalOrderDetail ref="detailRef" />
</template>
