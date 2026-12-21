<!-- 付款单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpAccountRespVO } from '@/api/erp/finance/account'
import type { ErpFinancePaymentPageReqVO, ErpFinancePaymentRespVO } from '@/api/erp/finance/payment'
import type { ErpSupplierRespVO } from '@/api/erp/purchase/supplier'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getAccountSimpleList } from '@/api/erp/finance/account'
import {
  deleteFinancePayment,
  exportFinancePayment,
  getFinancePaymentPage,
  updateFinancePaymentStatus
} from '@/api/erp/finance/payment'
import { getSupplierSimpleList } from '@/api/erp/purchase/supplier'
import { getSimpleUserList } from '@/api/system/user'
import { yuanFormatter } from '@/utils'
import { DICT_TYPE, ErpAuditStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'

import FinancePaymentForm from './modules/form.vue'

defineOptions({ name: 'ErpFinancePayment' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<ErpFinancePaymentRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpFinancePaymentPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  paymentTime: [],
  supplierId: undefined,
  creator: undefined,
  financeUserId: undefined,
  accountId: undefined,
  status: undefined,
  remark: undefined,
  bizNo: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const supplierList = ref<ErpSupplierRespVO[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const accountList = ref<ErpAccountRespVO[]>([])
const selectionList = ref<ErpFinancePaymentRespVO[]>([])
const formRef = ref<InstanceType<typeof FinancePaymentForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getFinancePaymentPage(queryParams)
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

/** 新增或编辑付款单 */
function handleForm(id?: number) {
  return formRef.value?.open(id ? 'update' : 'create', id)
}

/** 查看付款单详情 */
function handleDetail(id: number) {
  return formRef.value?.open('detail', id)
}

/** 删除付款单 */
async function handleDelete(ids: number[]) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteFinancePayment(ids)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
  selectionList.value = selectionList.value.filter((item) => !ids.includes(item.id))
}

/** 记录勾选的付款单 */
function handleSelectionChange(rows: ErpFinancePaymentRespVO[]) {
  selectionList.value = rows
}

/** 导出付款单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportFinancePayment(queryParams)
    download.excel(data, '付款单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 审批或反审批付款单 */
async function handleUpdateStatus(id: number, status: number) {
  try {
    await message.confirm(
      `确定${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}该付款单吗？`
    )
  } catch {
    return
  }
  // 发起审批或反审批
  await updateFinancePaymentStatus(id, status)
  message.success(`${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}成功`)
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(async () => {
  await handleQuery()
  // 加载供应商、用户、账户
  supplierList.value = await getSupplierSimpleList()
  userList.value = await getSimpleUserList()
  accountList.value = await getAccountSimpleList()
})
</script>

<template>
  <DocAlert
    title="【财务】采购付款、销售收款"
    url="https://doc.iocoder.cn/sale/finance-payment-receipt/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="付款单号" prop="no">
        <ElInput
          v-model="queryParams.no"
          placeholder="请输入付款单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="付款时间" prop="paymentTime">
        <ElDatePicker
          v-model="queryParams.paymentTime"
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
      <ElFormItem label="财务人员" prop="financeUserId">
        <ElSelect
          v-model="queryParams.financeUserId"
          clearable
          filterable
          placeholder="请选择财务人员"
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
      <ElFormItem label="付款账户" prop="accountId">
        <ElSelect
          v-model="queryParams.accountId"
          clearable
          filterable
          placeholder="请选择付款账户"
          class="!w-240px"
        >
          <ElOption
            v-for="item in accountList"
            :key="item.id"
            :label="item.name"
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
      <ElFormItem label="采购单号" prop="bizNo">
        <ElInput
          v-model="queryParams.bizNo"
          placeholder="请输入采购单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['erp:finance-payment:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:finance-payment:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
        <ElButton
          type="danger"
          plain
          @click="handleDelete(selectionList.map((item) => item.id))"
          v-hasPermi="['erp:finance-payment:delete']"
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
      <ElTableColumn min-width="180" label="付款单号" align="center" prop="no" />
      <ElTableColumn label="供应商" align="center" prop="supplierName" />
      <ElTableColumn
        label="付款时间"
        align="center"
        prop="paymentTime"
        :formatter="dateColumnFormatter"
        width="120px"
      />
      <ElTableColumn label="创建人" align="center" prop="creatorName" />
      <ElTableColumn label="财务人员" align="center" prop="financeUserName" />
      <ElTableColumn label="付款账户" align="center" prop="accountName" />
      <ElTableColumn label="合计付款" align="center" prop="totalPrice" :formatter="yuanFormatter" />
      <ElTableColumn
        label="优惠金额"
        align="center"
        prop="discountPrice"
        :formatter="yuanFormatter"
      />
      <ElTableColumn
        label="实际付款"
        align="center"
        prop="paymentPrice"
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
            v-hasPermi="['erp:finance-payment:query']"
          >
            详情
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:finance-payment:update']"
            :disabled="scope.row.status === ErpAuditStatusEnum.AUDITED"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleUpdateStatus(scope.row.id, ErpAuditStatusEnum.AUDITED)"
            v-hasPermi="['erp:finance-payment:update-status']"
            v-if="scope.row.status === ErpAuditStatusEnum.UNAUDITED"
          >
            审批
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleUpdateStatus(scope.row.id, ErpAuditStatusEnum.UNAUDITED)"
            v-hasPermi="['erp:finance-payment:update-status']"
            v-else
          >
            反审批
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete([scope.row.id])"
            v-hasPermi="['erp:finance-payment:delete']"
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
  <FinancePaymentForm ref="formRef" @success="handleRefresh" />
</template>
