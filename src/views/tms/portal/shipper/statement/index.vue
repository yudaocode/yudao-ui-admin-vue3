<!-- 货主端运费对账列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  ShipperPortalStatementPageReqVO,
  ShipperPortalStatementPageRespVO
} from '@/api/tms/portal/shipper/statement'

import { getStatementPage } from '@/api/tms/portal/shipper/statement'
import { DICT_TYPE, TmsCustomerConfirmStatusEnum } from '@/utils/constants'
import { formatFenToYuan } from '@/utils/number'

import PortalStatementDetail from './modules/detail.vue'

defineOptions({ name: 'TmsShipperPortalStatement' })

const loading = ref(true)
const list = ref<ShipperPortalStatementPageRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ShipperPortalStatementPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  statementNo: undefined,
  month: undefined,
  portalStatus: undefined
})
const queryFormRef = ref<FormInstance>()
const activeStatus = ref('all')
const detailRef = ref<InstanceType<typeof PortalStatementDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getStatementPage(queryParams)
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

/** 切换确认状态页签 */
function handleTabChange() {
  queryParams.portalStatus = activeStatus.value === 'all' ? undefined : Number(activeStatus.value)
  handleQuery()
}

/** 核对或查看对账单详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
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
      <ElFormItem label="对账单号" prop="statementNo">
        <ElInput
          v-model="queryParams.statementNo"
          class="!w-240px"
          clearable
          placeholder="请输入对账单号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="账期月份" prop="month">
        <ElDatePicker
          v-model="queryParams.month"
          class="!w-240px"
          clearable
          placeholder="请选择账期月份"
          type="month"
          value-format="YYYY-MM"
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
      <ElTabPane label="全部账单" name="all" />
      <ElTabPane :name="String(TmsCustomerConfirmStatusEnum.PENDING)" label="待我确认" />
      <ElTabPane :name="String(TmsCustomerConfirmStatusEnum.CONFIRMED)" label="我已确认" />
      <ElTabPane :name="String(TmsCustomerConfirmStatusEnum.DISPUTED)" label="有异议" />
    </ElTabs>
    <ElTable v-loading="loading" :data="list" :stripe="true">
      <ElTableColumn label="对账单号 / 账期" min-width="200">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">
            {{ row.statementNo }}
          </ElButton>
          <div class="text-12px text-gray-500">{{ row.periodStart }} 至 {{ row.periodEnd }}</div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="货主" prop="customerName" min-width="150" />
      <ElTableColumn align="center" label="订单数" width="90">
        <template #default="{ row }">{{ row.orderCount }} 票</template>
      </ElTableColumn>
      <ElTableColumn align="right" label="运费总额(元)" prop="freightTotal" width="140">
        <template #default="{ row }">
          {{ formatFenToYuan(row.freightTotal) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="已付(元)" prop="paidTotal" width="130">
        <template #default="{ row }">
          {{ formatFenToYuan(row.paidTotal) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="right" label="待付(元)" width="130">
        <template #default="{ row }">
          {{ formatFenToYuan(row.freightTotal - row.paidTotal) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="确认状态" prop="portalStatus" width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_CUSTOMER_CONFIRM_STATUS" :value="row.portalStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="110">
        <template #default="{ row }">
          <ElButton
            v-if="row.portalStatus === TmsCustomerConfirmStatusEnum.PENDING"
            link
            type="primary"
            @click="handleDetail(row.id)"
          >
            核对确认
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

  <!-- 对账单明细与确认 -->
  <PortalStatementDetail ref="detailRef" @success="handleRefresh" />
</template>
