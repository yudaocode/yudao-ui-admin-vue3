<!-- 货主端轨迹与回单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ShipperPortalTransitPageReqVO,
  ShipperPortalTransitPageRespVO
} from '@/api/tms/portal/shipper/transit'

import { getTransitPage } from '@/api/tms/portal/shipper/transit'
import { DICT_TYPE, TmsOrderStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'

import PortalTransitDetail from './modules/detail.vue'

defineOptions({ name: 'TmsShipperPortalTransit' })

const route = useRoute()

const loading = ref(true)
const list = ref<ShipperPortalTransitPageRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ShipperPortalTransitPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  keyword: undefined,
  statuses: undefined
})
const queryFormRef = ref<FormInstance>()
const activeStatus = ref('all')
const detailRef = ref<InstanceType<typeof PortalTransitDetail>>()
const statusOptions = getIntDictOptions(DICT_TYPE.TMS_ORDER_STATUS).filter(
  (dict) =>
    dict.value !== TmsOrderStatusEnum.PENDING_ACCEPT && dict.value !== TmsOrderStatusEnum.CANCELED
)

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTransitPage(queryParams)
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

/** 查看轨迹与回单详情 */
function handleDetail(row: ShipperPortalTransitPageRespVO) {
  detailRef.value?.open(row)
}

/** 从托运订单跳转时，按订单号查询 */
watch(
  () => route.query.keyword,
  (keyword) => {
    if (keyword) {
      queryParams.keyword = String(keyword)
    }
    handleQuery()
  },
  { immediate: true }
)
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

  <!-- 列表 -->
  <ContentWrap>
    <ElTabs v-model="activeStatus" @tab-change="handleTabChange">
      <ElTabPane label="全部" name="all" />
      <ElTabPane
        v-for="dict in statusOptions"
        :key="dict.value"
        :label="dict.label"
        :name="String(dict.value)"
      />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn label="订单号 / 委托单号" min-width="190">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row)">{{ row.orderNo }}</ElButton>
          <div class="text-12px text-gray-500">{{ row.customerOrderNo }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="起止城市" min-width="180">
        <template #default="{ row }"> {{ row.originCity }} → {{ row.destinationCity }} </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" prop="status" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_ORDER_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="最新节点" min-width="200">
        <template #default="{ row }">
          <div>{{ row.latestNodeName || '暂无节点' }}</div>
          <div class="text-12px text-gray-500">{{ formatDateTime(row.latestNodeTime) }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="电子回单" prop="podStatus" width="120" />
      <ElTableColumn align="center" label="异常" width="90">
        <template #default="{ row }">
          <ElTag v-if="row.hasException" type="warning">有异常</ElTag>
          <span v-else>无</span>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="120">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['tms:portal-shipper-transit:query']"
            link
            type="primary"
            @click="handleDetail(row)"
          >
            轨迹与回单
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

  <!-- 轨迹与回单详情 -->
  <PortalTransitDetail ref="detailRef" />
</template>
