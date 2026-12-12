<!-- 销售退货列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmReturnSalesPageReqVO, MesWmReturnSalesRespVO } from '@/api/mes/wm/return-sales'

import {
  cancelReturnSales,
  deleteReturnSales,
  exportReturnSales,
  getReturnSalesPage
} from '@/api/mes/wm/return-sales'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateFormatter2 } from '@/utils/date'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MesWmReturnSalesStatusEnum } from '@/views/mes/utils/constants'

import ReturnSalesForm from './modules/form.vue'

defineOptions({ name: 'MesWmReturnSales' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmReturnSalesRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmReturnSalesPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  salesOrderCode: undefined,
  clientId: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ReturnSalesForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getReturnSalesPage(queryParams)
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

/** 新增或编辑销售退货 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消销售退货 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该销售退货单？取消后不可恢复。')
    await cancelReturnSales(id)
    message.success('取消成功')
    await handleRefresh()
  } catch {}
}

/** 删除销售退货 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteReturnSales(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出销售退货 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportReturnSales(queryParams)
    download.excel(data, '销售退货单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【仓库】发货通知、销售出库、销售退货"
    url="https://doc.iocoder.cn/mes/wm/sales-out/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="退货单编号" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入退货单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="退货单名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入退货单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="销售订单号" prop="salesOrderCode">
        <el-input
          v-model="queryParams.salesOrderCode"
          placeholder="请输入销售订单号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="客户" prop="clientId">
        <MdClientSelect v-model="queryParams.clientId" clearable class="!w-240px" />
      </el-form-item>
      <el-form-item label="单据状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_RETURN_SALES_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-return-sales:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-return-sales:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="退货单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="退货单名称" align="center" prop="name" min-width="150" />
      <el-table-column label="销售订单号" align="center" prop="salesOrderCode" min-width="140" />
      <el-table-column label="客户编码" align="center" prop="clientCode" min-width="120" />
      <el-table-column label="客户名称" align="center" prop="clientName" min-width="150" />
      <el-table-column label="退货原因" align="center" prop="returnReason" min-width="150" />
      <el-table-column
        label="退货日期"
        align="center"
        prop="returnDate"
        :formatter="dateFormatter2"
        width="180px"
      />
      <el-table-column label="单据状态" align="center" prop="status" min-width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_RETURN_SALES_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-return-sales:update']"
            v-if="scope.row.status === MesWmReturnSalesStatusEnum.PREPARE"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-return-sales:delete']"
            v-if="scope.row.status === MesWmReturnSalesStatusEnum.PREPARE"
          >
            删除
          </el-button>
          <!-- 待检验：执行质检（提示去质检模块操作） -->
          <el-button
            link
            type="warning"
            v-if="scope.row.status === MesWmReturnSalesStatusEnum.CONFIRMED"
            @click="message.alert('请前往【质量管理 - 退货检验（RQC）】中进行退货检验操作')"
          >
            执行质检
          </el-button>
          <!-- 待执行：执行退货（进入弹窗） -->
          <el-button
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm-return-sales:finish']"
            v-if="scope.row.status === MesWmReturnSalesStatusEnum.APPROVING"
          >
            执行退货
          </el-button>
          <!-- 待上架：执行上架（进入弹窗） -->
          <el-button
            link
            type="success"
            @click="handleForm('stock', scope.row.id)"
            v-hasPermi="['mes:wm-return-sales:stock']"
            v-if="scope.row.status === MesWmReturnSalesStatusEnum.APPROVED"
          >
            执行上架
          </el-button>
          <!-- 待检验、待执行、待上架：取消 -->
          <el-button
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm-return-sales:cancel']"
            v-if="
              [
                MesWmReturnSalesStatusEnum.CONFIRMED,
                MesWmReturnSalesStatusEnum.APPROVING,
                MesWmReturnSalesStatusEnum.APPROVED
              ].includes(scope.row.status)
            "
          >
            取消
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
  <ReturnSalesForm ref="formRef" @success="handleRefresh" />
</template>
