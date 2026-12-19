<!-- 收款单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpAccountRespVO } from '@/api/erp/finance/account'
import type { ErpFinanceReceiptPageReqVO, ErpFinanceReceiptRespVO } from '@/api/erp/finance/receipt'
import type { ErpCustomerRespVO } from '@/api/erp/sale/customer'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getAccountSimpleList } from '@/api/erp/finance/account'
import {
  deleteFinanceReceipt,
  exportFinanceReceipt,
  getFinanceReceiptPage,
  updateFinanceReceiptStatus
} from '@/api/erp/finance/receipt'
import { getCustomerSimpleList } from '@/api/erp/sale/customer'
import { getSimpleUserList } from '@/api/system/user'
import { yuanFormatter } from '@/utils'
import { DICT_TYPE, ErpAuditStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'

import FinanceReceiptForm from './modules/form.vue'

defineOptions({ name: 'ErpFinanceReceipt' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<ErpFinanceReceiptRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpFinanceReceiptPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  receiptTime: [],
  customerId: undefined,
  creator: undefined,
  financeUserId: undefined,
  accountId: undefined,
  status: undefined,
  remark: undefined,
  bizNo: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const customerList = ref<ErpCustomerRespVO[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const accountList = ref<ErpAccountRespVO[]>([])
const selectionList = ref<ErpFinanceReceiptRespVO[]>([])
const formRef = ref<InstanceType<typeof FinanceReceiptForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getFinanceReceiptPage(queryParams)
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

/** 新增或编辑收款单 */
function handleForm(id?: number) {
  return formRef.value?.open(id ? 'update' : 'create', id)
}

/** 查看收款单详情 */
function handleDetail(id: number) {
  return formRef.value?.open('detail', id)
}

/** 删除收款单 */
async function handleDelete(ids: number[]) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteFinanceReceipt(ids)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
    selectionList.value = selectionList.value.filter((item) => !ids.includes(item.id))
  } catch {}
}

/** 记录勾选的收款单 */
function handleSelectionChange(rows: ErpFinanceReceiptRespVO[]) {
  selectionList.value = rows
}

/** 导出收款单 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportFinanceReceipt(queryParams)
    download.excel(data, '收款单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 审批或反审批收款单 */
async function handleUpdateStatus(id: number, status: number) {
  try {
    await message.confirm(
      `确定${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}该收款单吗？`
    )
    // 发起审批或反审批
    await updateFinanceReceiptStatus(id, status)
    message.success(`${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}成功`)
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(async () => {
  await handleQuery()
  // 加载客户、用户、账户
  customerList.value = await getCustomerSimpleList()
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
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="收款单号" prop="no">
        <el-input
          v-model="queryParams.no"
          placeholder="请输入收款单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="收款时间" prop="receiptTime">
        <el-date-picker
          v-model="queryParams.receiptTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="客户" prop="customerId">
        <el-select
          v-model="queryParams.customerId"
          clearable
          filterable
          placeholder="请选择客户"
          class="!w-240px"
        >
          <el-option
            v-for="item in customerList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="创建人" prop="creator">
        <el-select
          v-model="queryParams.creator"
          clearable
          filterable
          placeholder="请选择创建人"
          class="!w-240px"
        >
          <el-option
            v-for="item in userList"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="财务人员" prop="financeUserId">
        <el-select
          v-model="queryParams.financeUserId"
          clearable
          filterable
          placeholder="请选择财务人员"
          class="!w-240px"
        >
          <el-option
            v-for="item in userList"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="收款账户" prop="accountId">
        <el-select
          v-model="queryParams.accountId"
          clearable
          filterable
          placeholder="请选择收款账户"
          class="!w-240px"
        >
          <el-option
            v-for="item in accountList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.ERP_AUDIT_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="queryParams.remark"
          placeholder="请输入备注"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="销售单号" prop="bizNo">
        <el-input
          v-model="queryParams.bizNo"
          placeholder="请输入销售单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['erp:finance-receipt:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:finance-receipt:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
        <el-button
          type="danger"
          plain
          @click="handleDelete(selectionList.map((item) => item.id))"
          v-hasPermi="['erp:finance-receipt:delete']"
          :disabled="selectionList.length === 0"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      @selection-change="handleSelectionChange"
    >
      <el-table-column width="30" label="选择" type="selection" />
      <el-table-column min-width="180" label="收款单号" align="center" prop="no" />
      <el-table-column label="客户" align="center" prop="customerName" />
      <el-table-column
        label="收款时间"
        align="center"
        prop="receiptTime"
        :formatter="dateColumnFormatter"
        width="120px"
      />
      <el-table-column label="创建人" align="center" prop="creatorName" />
      <el-table-column label="财务人员" align="center" prop="financeUserName" />
      <el-table-column label="收款账户" align="center" prop="accountName" />
      <el-table-column
        label="合计收款"
        align="center"
        prop="totalPrice"
        :formatter="yuanFormatter"
      />
      <el-table-column
        label="优惠金额"
        align="center"
        prop="discountPrice"
        :formatter="yuanFormatter"
      />
      <el-table-column
        label="实际收款"
        align="center"
        prop="receiptPrice"
        :formatter="yuanFormatter"
      />
      <el-table-column label="状态" align="center" fixed="right" width="90" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.ERP_AUDIT_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" fixed="right" width="220">
        <template #default="scope">
          <el-button
            link
            @click="handleDetail(scope.row.id)"
            v-hasPermi="['erp:finance-receipt:query']"
          >
            详情
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:finance-receipt:update']"
            :disabled="scope.row.status === ErpAuditStatusEnum.AUDITED"
          >
            编辑
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleUpdateStatus(scope.row.id, ErpAuditStatusEnum.AUDITED)"
            v-hasPermi="['erp:finance-receipt:update-status']"
            v-if="scope.row.status === ErpAuditStatusEnum.UNAUDITED"
          >
            审批
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleUpdateStatus(scope.row.id, ErpAuditStatusEnum.UNAUDITED)"
            v-hasPermi="['erp:finance-receipt:update-status']"
            v-else
          >
            反审批
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete([scope.row.id])"
            v-hasPermi="['erp:finance-receipt:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <FinanceReceiptForm ref="formRef" @success="handleRefresh" />
</template>
