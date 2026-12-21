<!-- 产品库存明细列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { ErpStockRecordPageReqVO, ErpStockRecordRespVO } from '@/api/erp/stock/record'

import { getProductSimpleList } from '@/api/erp/product/product'
import { exportStockRecord, getStockRecordPage } from '@/api/erp/stock/record'
import { countFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { WarehouseSelect } from '@/views/erp/stock/warehouse/components'

defineOptions({ name: 'ErpStockRecord' })

const message = useMessage()

const loading = ref(true)
const list = ref<ErpStockRecordRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpStockRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  productId: undefined,
  warehouseId: undefined,
  bizType: undefined,
  bizNo: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const productList = ref<ErpProductRespVO[]>([])
const warehouseSelectRef = ref<InstanceType<typeof WarehouseSelect>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getStockRecordPage(queryParams)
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

/** 导出产品库存明细 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportStockRecord(queryParams)
    download.excel(data, '产品库存明细.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 激活时刷新列表 */
onActivated(handleRefresh)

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
      <ElFormItem label="类型" prop="bizType">
        <ElSelect v-model="queryParams.bizType" placeholder="请选择类型" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.ERP_STOCK_RECORD_BIZ_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="业务单号" prop="bizNo">
        <ElInput
          v-model="queryParams.bizNo"
          placeholder="请输入业务单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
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
          v-hasPermi="['erp:stock-record:export']"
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
      <ElTableColumn label="产品分类" align="center" prop="categoryName" />
      <ElTableColumn label="产品单位" align="center" prop="unitName" />
      <ElTableColumn label="仓库" align="center" prop="warehouseName" />
      <ElTableColumn label="类型" align="center" prop="bizType" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.ERP_STOCK_RECORD_BIZ_TYPE" :value="scope.row.bizType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="出入库单号" align="center" prop="bizNo" width="200" />
      <ElTableColumn
        label="出入库日期"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="出入库数量" align="center" prop="count" :formatter="countFormatter" />
      <ElTableColumn label="库存量" align="center" prop="totalCount" :formatter="countFormatter" />
      <ElTableColumn label="操作人" align="center" prop="creatorName" />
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
