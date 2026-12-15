<!-- 库存盘点单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { ErpStockCheckPageReqVO, ErpStockCheckRespVO } from '@/api/erp/stock/check'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getProductSimpleList } from '@/api/erp/product/product'
import {
  deleteStockCheck,
  exportStockCheck,
  getStockCheckPage,
  updateStockCheckStatus
} from '@/api/erp/stock/check'
import { getSimpleUserList } from '@/api/system/user'
import { yuanFormatter, countFormatter } from '@/utils'
import { DICT_TYPE, ErpAuditStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'
import { WarehouseSelect } from '@/views/erp/stock/warehouse/components'

import StockCheckForm from './modules/form.vue'

defineOptions({ name: 'ErpStockCheck' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<ErpStockCheckRespVO[]>([])
const total = ref(0)
const queryParams = reactive<ErpStockCheckPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  productId: undefined,
  warehouseId: undefined,
  checkTime: [],
  status: undefined,
  remark: undefined,
  creator: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const selectionList = ref<ErpStockCheckRespVO[]>([])
const productList = ref<ErpProductRespVO[]>([])
const warehouseSelectRef = ref<InstanceType<typeof WarehouseSelect>>()
const userList = ref<UserSimpleRespVO[]>([])
const formRef = ref<InstanceType<typeof StockCheckForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getStockCheckPage(queryParams)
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

/** 新增或编辑库存盘点单 */
function handleForm(id?: number) {
  return formRef.value?.open(id ? 'update' : 'create', id)
}

/** 查看库存盘点单详情 */
function handleDetail(id: number) {
  return formRef.value?.open('detail', id)
}

/** 删除库存盘点单 */
async function handleDelete(ids: number[]) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteStockCheck(ids)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
    selectionList.value = selectionList.value.filter((item) => !ids.includes(item.id))
  } catch {}
}

/** 记录勾选的库存盘点单 */
function handleSelectionChange(rows: ErpStockCheckRespVO[]) {
  selectionList.value = rows
}

/** 导出库存盘点单 */
async function handleExport() {
  try {
    await message.exportConfirm()
    exportLoading.value = true
    // 发起导出
    const data = await exportStockCheck(queryParams)
    download.excel(data, '其它盘点单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 审批或反审批库存盘点单 */
async function handleUpdateStatus(id: number, status: number) {
  try {
    await message.confirm(
      `确定${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}该盘点单吗？`
    )
    // 发起审批或反审批
    await updateStockCheckStatus(id, status)
    message.success(`${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}成功`)
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 加载产品、仓库列表、用户
  productList.value = await getProductSimpleList()
  await warehouseSelectRef.value?.load()
  userList.value = await getSimpleUserList()
})
</script>

<template>
  <DocAlert title="【库存】库存调拨、库存盘点" url="https://doc.iocoder.cn/erp/stock-move-check/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="盘点单号" prop="no">
        <el-input
          v-model="queryParams.no"
          placeholder="请输入盘点单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="产品" prop="productId">
        <el-select
          v-model="queryParams.productId"
          clearable
          filterable
          placeholder="请选择产品"
          class="!w-240px"
        >
          <el-option
            v-for="item in productList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="盘点时间" prop="checkTime">
        <el-date-picker
          v-model="queryParams.checkTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="仓库" prop="warehouseId">
        <WarehouseSelect
          ref="warehouseSelectRef"
          v-model="queryParams.warehouseId"
          class="!w-240px"
        />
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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['erp:stock-check:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['erp:stock-check:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
        <el-button
          type="danger"
          plain
          @click="handleDelete(selectionList.map((item) => item.id))"
          v-hasPermi="['erp:stock-check:delete']"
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
      <el-table-column min-width="180" label="盘点单号" align="center" prop="no" />
      <el-table-column label="产品信息" align="center" prop="productNames" min-width="200" />
      <el-table-column
        label="盘点时间"
        align="center"
        prop="checkTime"
        :formatter="dateColumnFormatter"
        width="120px"
      />
      <el-table-column label="创建人" align="center" prop="creatorName" />
      <el-table-column label="数量" align="center" prop="totalCount" :formatter="countFormatter" />
      <el-table-column label="金额" align="center" prop="totalPrice" :formatter="yuanFormatter" />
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
            v-hasPermi="['erp:stock-check:query']"
          >
            详情
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['erp:stock-check:update']"
            :disabled="scope.row.status === ErpAuditStatusEnum.AUDITED"
          >
            编辑
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleUpdateStatus(scope.row.id, ErpAuditStatusEnum.AUDITED)"
            v-hasPermi="['erp:stock-check:update-status']"
            v-if="scope.row.status === ErpAuditStatusEnum.UNAUDITED"
          >
            审批
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleUpdateStatus(scope.row.id, ErpAuditStatusEnum.UNAUDITED)"
            v-hasPermi="['erp:stock-check:update-status']"
            v-else
          >
            反审批
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete([scope.row.id])"
            v-hasPermi="['erp:stock-check:delete']"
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
  <StockCheckForm ref="formRef" @success="handleRefresh" />
</template>
