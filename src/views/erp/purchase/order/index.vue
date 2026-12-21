<!-- 采购订单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { ErpPurchaseOrderPageReqVO, ErpPurchaseOrderRespVO } from '@/api/erp/purchase/order'
import type { ErpSupplierRespVO } from '@/api/erp/purchase/supplier'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getProductSimpleList } from '@/api/erp/product/product'
import {
  deletePurchaseOrder,
  exportPurchaseOrder,
  getPurchaseOrderPage,
  updatePurchaseOrderStatus
} from '@/api/erp/purchase/order'
import { getSupplierSimpleList } from '@/api/erp/purchase/supplier'
import { getSimpleUserList } from '@/api/system/user'
import { yuanFormatter, countFormatter } from '@/utils'
import { DICT_TYPE, ErpAuditStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'

import PurchaseOrderForm from './modules/form.vue'

defineOptions({ name: 'ErpPurchaseOrder' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<ErpPurchaseOrderRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpPurchaseOrderPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  supplierId: undefined,
  productId: undefined,
  orderTime: [],
  status: undefined,
  remark: undefined,
  creator: undefined,
  inStatus: undefined,
  returnStatus: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const productList = ref<ErpProductRespVO[]>([])
const supplierList = ref<ErpSupplierRespVO[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const selectionList = ref<ErpPurchaseOrderRespVO[]>([])
const formRef = ref<InstanceType<typeof PurchaseOrderForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPurchaseOrderPage(queryParams)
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

/** 新增或编辑采购订单 */
function handleForm(id?: number) {
  formRef.value?.open(id ? 'update' : 'create', id)
}

/** 查看采购订单详情 */
function handleDetail(id: number) {
  formRef.value?.open('detail', id)
}

/** 删除采购订单 */
async function handleDelete(ids: number[]) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePurchaseOrder(ids)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
  selectionList.value = selectionList.value.filter((item) => !ids.includes(item.id))
}

/** 记录勾选的采购订单 */
function handleSelectionChange(rows: ErpPurchaseOrderRespVO[]) {
  selectionList.value = rows
}

/** 导出采购订单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportPurchaseOrder(queryParams)
    download.excel(data, '销售订单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 审批或反审批采购订单 */
async function handleUpdateStatus(id: number, status: number) {
  try {
    await message.confirm(
      `确定${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}该订单吗？`
    )
  } catch {
    return
  }
  // 发起审批或反审批
  await updatePurchaseOrderStatus(id, status)
  message.success(`${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}成功`)
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  productList.value = await getProductSimpleList()
  supplierList.value = await getSupplierSimpleList()
  userList.value = await getSimpleUserList()
})
</script>

<template>
  <DocAlert title="【采购】采购订单、入库、退货" url="https://doc.iocoder.cn/erp/purchase/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="订单单号" prop="no">
        <ElInput
          v-model="queryParams.no"
          placeholder="请输入订单单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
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
      <ElFormItem label="订单时间" prop="orderTime">
        <ElDatePicker
          v-model="queryParams.orderTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="供应商" prop="supplierId">
        <ElSelect
          v-model="queryParams.supplierId"
          clearable
          filterable
          placeholder="请选择供应商"
          class="!w-240px"
        >
          <ElOption
            v-for="item in supplierList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建人" prop="creator">
        <ElSelect
          v-model="queryParams.creator"
          clearable
          filterable
          placeholder="请选择创建人"
          class="!w-240px"
        >
          <ElOption
            v-for="item in userList"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.ERP_AUDIT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="queryParams.remark"
          placeholder="请输入备注"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="入库数量" prop="inStatus">
        <ElSelect
          v-model="queryParams.inStatus"
          placeholder="请选择入库数量"
          clearable
          class="!w-240px"
        >
          <ElOption label="未入库" value="0" />
          <ElOption label="部分入库" value="1" />
          <ElOption label="全部入库" value="2" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="退货数量" prop="returnStatus">
        <ElSelect
          v-model="queryParams.returnStatus"
          placeholder="请选择退货数量"
          clearable
          class="!w-240px"
        >
          <ElOption label="未退货" value="0" />
          <ElOption label="部分退货" value="1" />
          <ElOption label="全部退货" value="2" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['erp:purchase-order:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:purchase-order:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
        <ElButton
          type="danger"
          plain
          @click="handleDelete(selectionList.map((item) => item.id))"
          v-hasPermi="['erp:purchase-order:delete']"
          :disabled="selectionList.length === 0"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      @selection-change="handleSelectionChange"
    >
      <ElTableColumn width="30" label="选择" type="selection" />
      <ElTableColumn min-width="180" label="订单单号" align="center" prop="no" />
      <ElTableColumn label="产品信息" align="center" prop="productNames" min-width="200" />
      <ElTableColumn label="供应商" align="center" prop="supplierName" />
      <ElTableColumn
        label="订单时间"
        align="center"
        prop="orderTime"
        :formatter="dateColumnFormatter"
        width="120px"
      />
      <ElTableColumn label="创建人" align="center" prop="creatorName" />
      <ElTableColumn label="总数量" align="center" prop="totalCount" :formatter="countFormatter" />
      <ElTableColumn label="入库数量" align="center" prop="inCount" :formatter="countFormatter" />
      <ElTableColumn
        label="退货数量"
        align="center"
        prop="returnCount"
        :formatter="countFormatter"
      />
      <ElTableColumn
        label="金额合计"
        align="center"
        prop="totalProductPrice"
        :formatter="yuanFormatter"
      />
      <ElTableColumn label="含税金额" align="center" prop="totalPrice" :formatter="yuanFormatter" />
      <ElTableColumn
        label="支付订金"
        align="center"
        prop="depositPrice"
        :formatter="yuanFormatter"
      />
      <ElTableColumn label="状态" align="center" fixed="right" width="90" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.ERP_AUDIT_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" fixed="right" width="220">
        <template #default="scope">
          <ElButton
            link
            @click="handleDetail(scope.row.id)"
            v-hasPermi="['erp:purchase-order:query']"
          >
            详情
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:purchase-order:update']"
            :disabled="scope.row.status === ErpAuditStatusEnum.AUDITED"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleUpdateStatus(scope.row.id, ErpAuditStatusEnum.AUDITED)"
            v-hasPermi="['erp:purchase-order:update-status']"
            v-if="scope.row.status === ErpAuditStatusEnum.UNAUDITED"
          >
            审批
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleUpdateStatus(scope.row.id, ErpAuditStatusEnum.UNAUDITED)"
            v-hasPermi="['erp:purchase-order:update-status']"
            v-else
          >
            反审批
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete([scope.row.id])"
            v-hasPermi="['erp:purchase-order:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <PurchaseOrderForm ref="formRef" @success="handleRefresh" />
</template>
