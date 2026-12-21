<!-- 批次追溯列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmBatchPageReqVO, MesWmBatchRespVO } from '@/api/mes/wm/batch'

import { getBatchPage } from '@/api/mes/wm/batch'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'

import BatchTraceDetail from './modules/trace-detail.vue'

defineOptions({ name: 'BatchTrace' })

const loading = ref(true)
const list = ref<MesWmBatchRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmBatchPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  itemId: undefined,
  vendorId: undefined,
  clientId: undefined,
  salesOrderCode: undefined,
  purchaseOrderCode: undefined
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof BatchTraceDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBatchPage(queryParams)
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

/** 查看批次追溯 */
function handleDetail(row: MesWmBatchRespVO) {
  detailRef.value?.open(row)
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【仓库】批次管理、库存现有量、库存事务"
    url="https://doc.iocoder.cn/mes/wm/stock/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="批次号" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入批次号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="产品物料" prop="itemId">
        <MdItemSelect v-model="queryParams.itemId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="供应商" prop="vendorId">
        <MdVendorSelect v-model="queryParams.vendorId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="客户" prop="clientId">
        <MdClientSelect v-model="queryParams.clientId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="销售订单编号" prop="salesOrderCode">
        <ElInput
          v-model="queryParams.salesOrderCode"
          placeholder="请输入销售订单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="采购订单编号" prop="purchaseOrderCode">
        <ElInput
          v-model="queryParams.purchaseOrderCode"
          placeholder="请输入采购订单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" />搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" />重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="批次编号" align="center" prop="code" />
      <ElTableColumn label="产品物料编码" align="center" prop="itemCode" />
      <ElTableColumn label="产品物料名称" align="center" prop="itemName" />
      <ElTableColumn label="规格型号" align="center" prop="itemSpecification" />
      <ElTableColumn label="单位" align="center" prop="unitName" />
      <ElTableColumn label="供应商编码" align="center" prop="vendorCode" />
      <ElTableColumn label="供应商名称" align="center" prop="vendorName" />
      <ElTableColumn label="客户编码" align="center" prop="clientCode" />
      <ElTableColumn label="客户名称" align="center" prop="clientName" />
      <ElTableColumn label="销售订单编号" align="center" prop="salesOrderCode" />
      <ElTableColumn label="采购订单编号" align="center" prop="purchaseOrderCode" />
      <ElTableColumn label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['mes:wm-batch:query']"
          >
            批次追溯
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 详情弹窗 -->
  <BatchTraceDetail ref="detailRef" />
</template>
