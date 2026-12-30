<!-- 库存流水列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  WmsInventoryHistoryPageReqVO,
  WmsInventoryHistoryRespVO
} from '@/api/wms/inventory/history'

import { getInventoryHistoryPage } from '@/api/wms/inventory/history'
import { formatYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter, defaultShortcuts } from '@/utils/date'
import { WmsWarehouseSelect } from '@/views/wms/md/warehouse/components'
import { formatQuantity } from '@/views/wms/utils'

defineOptions({ name: 'WmsInventoryHistory' })

const loading = ref(true)
const list = ref<WmsInventoryHistoryRespVO[]>([])
const total = ref(0)
const queryParams = reactive<WmsInventoryHistoryPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  orderType: undefined,
  orderNo: undefined,
  itemCode: undefined,
  itemName: undefined,
  skuCode: undefined,
  skuName: undefined,
  warehouseId: undefined,
  createTime: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getInventoryHistoryPage(queryParams)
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【库存】库存记录、流水、统计" url="https://doc.iocoder.cn/wms/inventory/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="单据类型" prop="orderType">
        <ElSelect
          v-model="queryParams.orderType"
          class="!w-240px"
          clearable
          placeholder="请选择单据类型"
          @change="handleQuery"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.WMS_ORDER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="单据号" prop="orderNo">
        <ElInput
          v-model="queryParams.orderNo"
          class="!w-240px"
          clearable
          placeholder="请输入单据号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="仓库" prop="warehouseId">
        <WmsWarehouseSelect v-model="queryParams.warehouseId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="商品编号" prop="itemCode">
        <ElInput
          v-model="queryParams.itemCode"
          class="!w-240px"
          clearable
          placeholder="请输入商品编号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="商品名称" prop="itemName">
        <ElInput
          v-model="queryParams.itemName"
          class="!w-240px"
          clearable
          placeholder="请输入商品名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="规格编号" prop="skuCode">
        <ElInput
          v-model="queryParams.skuCode"
          class="!w-240px"
          clearable
          placeholder="请输入规格编号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="规格名称" prop="skuName">
        <ElInput
          v-model="queryParams.skuName"
          class="!w-240px"
          clearable
          placeholder="请输入规格名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="操作时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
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
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <div class="mb-12px text-16px font-500">库存流水</div>
    <ElTable
      v-loading="loading"
      cell-class-name="!align-top"
      :data="list"
      :show-overflow-tooltip="true"
      border
    >
      <ElTableColumn fixed="left" label="单据号" prop="orderNo" width="180" />
      <ElTableColumn align="center" fixed="left" label="单据类型" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.WMS_ORDER_TYPE" :value="scope.row.orderType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="商品信息" min-width="220">
        <template #default="scope">
          <div class="text-14px">{{ scope.row.itemName }}</div>
          <div v-if="scope.row.itemCode" class="text-12px text-gray-500">
            商品编号：{{ scope.row.itemCode }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="规格信息" min-width="180">
        <template #default="scope">
          <div class="text-14px">{{ scope.row.skuName }}</div>
          <div v-if="scope.row.skuCode" class="text-12px text-gray-500">
            规格编号：{{ scope.row.skuCode }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="仓库" min-width="160">
        <template #default="scope">{{ scope.row.warehouseName }}</template>
      </ElTableColumn>
      <ElTableColumn align="right" label="操作前" min-width="110">
        <template #default="scope">{{ formatQuantity(scope.row.beforeQuantity) }}</template>
      </ElTableColumn>
      <ElTableColumn align="right" label="操作后" min-width="110">
        <template #default="scope">{{ formatQuantity(scope.row.afterQuantity) }}</template>
      </ElTableColumn>
      <ElTableColumn label="数量/金额(元)" min-width="150">
        <template #default="scope">
          <div class="flex justify-between">
            <span>数量：</span>
            <span>{{ formatQuantity(scope.row.quantity) }}</span>
          </div>
          <div v-if="scope.row.price || scope.row.price === 0" class="flex justify-between">
            <span>单价：</span>
            <span>{{ formatYuan(scope.row.price) }}</span>
          </div>
          <div
            v-if="scope.row.totalPrice || scope.row.totalPrice === 0"
            class="flex justify-between"
          >
            <span>金额：</span>
            <span>{{ formatYuan(scope.row.totalPrice) }}</span>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        fixed="right"
        label="操作时间"
        prop="createTime"
        width="180"
      />
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
