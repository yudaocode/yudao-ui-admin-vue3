<!-- 可退款的采购退货单列表 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { ErpPurchaseReturnPageReqVO, ErpPurchaseReturnRespVO } from '@/api/erp/purchase/return'

import { getProductSimpleList } from '@/api/erp/product/product'
import { getPurchaseReturnPage } from '@/api/erp/purchase/return'
import { erpPriceInputFormatter, erpPriceTableColumnFormatter } from '@/utils'
import { dateColumnFormatter } from '@/utils/date'

defineOptions({ name: 'PurchaseReturnRefundEnableList' })
const emit = defineEmits<{ success: [value: ErpPurchaseReturnRespVO[]] }>()

const list = ref<ErpPurchaseReturnRespVO[]>([])
const total = ref(0)
const loading = ref(false)
const dialogVisible = ref(false)
const queryParams = reactive<ErpPurchaseReturnPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  productId: undefined,
  returnTime: [],
  refundEnable: true,
  supplierId: undefined
})
const queryFormRef = ref<FormInstance>()
const productList = ref<ErpProductRespVO[]>([])
const selectionList = ref<ErpPurchaseReturnRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPurchaseReturnPage(queryParams)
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

/** 记录勾选的采购退货单 */
function handleSelectionChange(rows: ErpPurchaseReturnRespVO[]) {
  selectionList.value = rows
}

/** 打开弹窗 */
async function open(supplierId: number) {
  dialogVisible.value = true
  await nextTick() // 等待，避免 queryFormRef 为空
  // 加载可退款的采购退货单列表
  queryParams.supplierId = supplierId
  await handleReset()
  // 加载产品列表
  productList.value = await getProductSimpleList()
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

defineExpose({ open })
</script>

<template>
  <Dialog
    title="选择采购退货（仅展示可退款）"
    v-model="dialogVisible"
    :appendToBody="true"
    :scroll="true"
    width="1080"
  >
    <ContentWrap>
      <!-- 搜索 -->
      <el-form
        class="-mb-15px"
        :model="queryParams"
        ref="queryFormRef"
        :inline="true"
        label-width="68px"
      >
        <el-form-item label="退货单号" prop="no">
          <el-input
            v-model="queryParams.no"
            placeholder="请输入退货单号"
            clearable
            @keyup.enter="handleQuery"
            class="!w-160px"
          />
        </el-form-item>
        <el-form-item label="产品" prop="productId">
          <el-select
            v-model="queryParams.productId"
            clearable
            filterable
            placeholder="请选择产品"
            class="!w-160px"
          >
            <el-option
              v-for="item in productList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="退货时间" prop="orderTime">
          <el-date-picker
            v-model="queryParams.returnTime"
            value-format="YYYY-MM-DD HH:mm:ss"
            type="daterange"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
            class="!w-160px"
          />
        </el-form-item>
        <el-form-item>
          <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
          <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        </el-form-item>
      </el-form>
    </ContentWrap>

    <!-- 列表 -->
    <ContentWrap>
      <el-table
        v-loading="loading"
        :data="list"
        :show-overflow-tooltip="true"
        :stripe="true"
        @selection-change="handleSelectionChange"
      >
        <el-table-column width="30" label="选择" type="selection" />
        <el-table-column min-width="180" label="退货单号" align="center" prop="no" />
        <el-table-column label="供应商" align="center" prop="supplierName" />
        <el-table-column label="产品信息" align="center" prop="productNames" min-width="200" />
        <el-table-column
          label="退货时间"
          align="center"
          prop="returnTime"
          :formatter="dateColumnFormatter"
          width="120px"
        />
        <el-table-column label="创建人" align="center" prop="creatorName" />
        <el-table-column
          label="应退金额"
          align="center"
          prop="totalPrice"
          :formatter="erpPriceTableColumnFormatter"
        />
        <el-table-column
          label="已退金额"
          align="center"
          prop="refundPrice"
          :formatter="erpPriceTableColumnFormatter"
        />
        <el-table-column label="未退金额" align="center">
          <template #default="scope">
            <span v-if="scope.row.refundPrice === scope.row.totalPrice">0</span>
            <el-tag type="danger" v-else>
              {{ erpPriceInputFormatter(scope.row.totalPrice - scope.row.refundPrice) }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </ContentWrap>
    <template #footer>
      <el-button :disabled="!selectionList.length" type="primary" @click="submitForm">
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
