<!-- 可收款的销售出库单列表 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { ErpSaleOutPageReqVO, ErpSaleOutRespVO } from '@/api/erp/sale/out'

import { getSimpleProductList } from '@/api/erp/product/product'
import { getSaleOutPage } from '@/api/erp/sale/out'
import { formatYuan, yuanFormatter } from '@/utils'
import { dateColumnFormatter } from '@/utils/date'

defineOptions({ name: 'SaleOutReceiptEnableList' })
const emit = defineEmits<{ success: [value: ErpSaleOutRespVO[]] }>()

const list = ref<ErpSaleOutRespVO[]>([])
const total = ref(0)
const loading = ref(false)
const dialogVisible = ref(false)
const queryParams = reactive<ErpSaleOutPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  productId: undefined,
  outTime: [],
  receiptEnable: true,
  customerId: undefined
})
const queryFormRef = ref<FormInstance>()
const productList = ref<ErpProductRespVO[]>([])
const selectionList = ref<ErpSaleOutRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSaleOutPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  selectionList.value = []
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 记录勾选的销售出库单 */
function handleSelectionChange(rows: ErpSaleOutRespVO[]) {
  selectionList.value = rows
}

/** 打开弹窗 */
async function open(customerId: number) {
  dialogVisible.value = true
  await nextTick() // 等待，避免 queryFormRef 为空
  // 加载可收款的销售出库单列表
  queryParams.customerId = customerId
  await handleReset()
  // 加载产品列表
  productList.value = await getSimpleProductList()
}

/** 提交选择 */
function submitForm() {
  try {
    emit('success', selectionList.value)
  } finally {
    // 关闭弹窗
    dialogVisible.value = false
  }
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog
    title="选择销售出库（仅展示可收款）"
    v-model="dialogVisible"
    :appendToBody="true"
    :scroll="true"
    width="1080"
  >
    <ContentWrap>
      <!-- 搜索 -->
      <ElForm
        class="-mb-15px"
        :model="queryParams"
        ref="queryFormRef"
        :inline="true"
        label-width="68px"
      >
        <ElFormItem label="出库单号" prop="no">
          <ElInput
            v-model="queryParams.no"
            placeholder="请输入出库单号"
            clearable
            @keyup.enter="handleQuery"
            class="!w-160px"
          />
        </ElFormItem>
        <ElFormItem label="产品" prop="productId">
          <ElSelect
            v-model="queryParams.productId"
            clearable
            filterable
            placeholder="请选择产品"
            class="!w-160px"
          >
            <ElOption
              v-for="item in productList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="出库时间" prop="orderTime">
          <ElDatePicker
            v-model="queryParams.outTime"
            value-format="YYYY-MM-DD HH:mm:ss"
            type="daterange"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
            class="!w-160px"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
          <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        </ElFormItem>
      </ElForm>
    </ContentWrap>

    <!-- 列表 -->
    <ContentWrap>
      <ElTable
        v-loading="loading"
        :data="list"
        :show-overflow-tooltip="true"
        :stripe="true"
        @selection-change="handleSelectionChange"
      >
        <ElTableColumn width="30" label="选择" type="selection" />
        <ElTableColumn min-width="180" label="出库单号" align="center" prop="no" />
        <ElTableColumn label="客户" align="center" prop="customerName" />
        <ElTableColumn label="产品信息" align="center" prop="productNames" min-width="200" />
        <ElTableColumn
          label="出库时间"
          align="center"
          prop="outTime"
          :formatter="dateColumnFormatter"
          width="120px"
        />
        <ElTableColumn label="创建人" align="center" prop="creatorName" />
        <ElTableColumn
          label="应收金额"
          align="center"
          prop="totalPrice"
          :formatter="yuanFormatter"
        />
        <ElTableColumn
          label="已收金额"
          align="center"
          prop="receiptPrice"
          :formatter="yuanFormatter"
        />
        <ElTableColumn label="未收金额" align="center">
          <template #default="scope">
            <span v-if="scope.row.receiptPrice === scope.row.totalPrice">0</span>
            <ElTag type="danger" v-else>
              {{ formatYuan(scope.row.totalPrice - scope.row.receiptPrice) }}
            </ElTag>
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
    <template #footer>
      <ElButton :disabled="!selectionList.length" type="primary" @click="submitForm">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
