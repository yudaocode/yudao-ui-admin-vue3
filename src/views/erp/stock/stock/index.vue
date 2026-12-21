<!-- 产品库存列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { ErpStockPageReqVO, ErpStockRespVO } from '@/api/erp/stock/stock'

import { getProductSimpleList } from '@/api/erp/product/product'
import { exportStock, getStockPage } from '@/api/erp/stock/stock'
import { countFormatter } from '@/utils'
import download from '@/utils/download'
import { WarehouseSelect } from '@/views/erp/stock/warehouse/components'

defineOptions({ name: 'ErpStock' })

const message = useMessage()

const loading = ref(true)
const list = ref<ErpStockRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpStockPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  productId: undefined,
  warehouseId: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const productList = ref<ErpProductRespVO[]>([])
const warehouseSelectRef = ref<InstanceType<typeof WarehouseSelect>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getStockPage(queryParams)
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
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 导出产品库存 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportStock(queryParams)
    download.excel(data, '产品库存.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 加载产品、仓库列表
  productList.value = await getProductSimpleList()
  await warehouseSelectRef.value?.load()
})
</script>

<template>
  <DocAlert title="【库存】产品库存、库存明细" url="https://doc.iocoder.cn/erp/stock/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="产品" prop="productId">
        <ElSelect
          v-model="queryParams.productId"
          clearable
          filterable
          placeholder="请选择产品"
          class="!w-240px"
        >
          <ElOption
            v-for="item in productList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="仓库" prop="warehouseId">
        <WarehouseSelect
          ref="warehouseSelectRef"
          v-model="queryParams.warehouseId"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:stock:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="产品名称" align="center" prop="productName" />
      <ElTableColumn label="产品单位" align="center" prop="unitName" />
      <ElTableColumn label="产品分类" align="center" prop="categoryName" />
      <ElTableColumn label="库存量" align="center" prop="count" :formatter="countFormatter" />
      <ElTableColumn label="仓库" align="center" prop="warehouseName" />
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
