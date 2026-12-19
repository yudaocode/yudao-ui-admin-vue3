<!-- 销售出库列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmProductSalesPageReqVO,
  MesWmProductSalesRespVO
} from '@/api/mes/wm/product-sales'

import {
  cancelProductSales,
  deleteProductSales,
  exportProductSales,
  getProductSalesPage
} from '@/api/mes/wm/product-sales'
import { DICT_TYPE, MesWmProductSalesStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'
import { MdClientSelect } from '@/views/mes/md/client/components'

import { ProductSalesForm } from './components'

defineOptions({ name: 'MesWmProductSales' })

const message = useMessage()
const { t } = useI18n()
const route = useRoute()
const router = useRouter()

const loading = ref(true)
const list = ref<MesWmProductSalesRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmProductSalesPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  salesOrderCode: undefined,
  clientId: undefined,
  shipmentDate: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ProductSalesForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProductSalesPage(queryParams)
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

/** 新增或编辑销售出库 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消销售出库 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该销售出库单？取消后不可恢复。')
    await cancelProductSales(id)
    message.success('取消成功')
    await handleRefresh()
  } catch {}
}

/** 删除销售出库 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteProductSales(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出销售出库 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportProductSales(queryParams)
    download.excel(data, '销售出库单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 从发货通知执行出库时，带入通知单打开新增；用后清除参数，避免刷新重复打开 */
function openNoticeCreate() {
  const noticeId = parseId(route.query.noticeId)
  if (!noticeId) {
    return
  }
  router.replace({ query: {} })
  if (!checkPermi(['mes:wm-product-sales:create'])) {
    return
  }
  formRef.value?.open('create', undefined, noticeId)
}

watch(() => route.query.noticeId, openNoticeCreate)

/** 初始化 */
onMounted(() => {
  handleRefresh()
  openNoticeCreate()
})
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
      <el-form-item label="出库单编号" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入出库单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="出库单名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入出库单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="销售订单编号" prop="salesOrderCode">
        <el-input
          v-model="queryParams.salesOrderCode"
          placeholder="请输入销售订单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="客户" prop="clientId">
        <MdClientSelect v-model="queryParams.clientId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="出库日期" prop="shipmentDate">
        <el-date-picker
          v-model="queryParams.shipmentDate"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="单据状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_PRODUCT_SALES_STATUS)"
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
          v-hasPermi="['mes:wm-product-sales:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-product-sales:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="出库单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="出库单名称" align="center" prop="name" min-width="150" />
      <el-table-column label="发货通知单号" align="center" prop="noticeCode" min-width="160" />
      <el-table-column label="销售订单编号" align="center" prop="salesOrderCode" min-width="160" />
      <el-table-column label="客户编码" align="center" prop="clientCode" min-width="120" />
      <el-table-column label="客户名称" align="center" prop="clientName" min-width="120" />
      <el-table-column label="收货人" align="center" prop="contactName" min-width="100" />
      <el-table-column label="联系方式" align="center" prop="contactTelephone" min-width="120" />
      <el-table-column label="收货地址" align="center" prop="contactAddress" min-width="180" />
      <el-table-column label="承运商" align="center" prop="carrier" min-width="120" />
      <el-table-column label="运输单号" align="center" prop="shippingNumber" min-width="160" />
      <el-table-column
        label="出库日期"
        align="center"
        prop="salesDate"
        :formatter="dateColumnFormatter"
        width="180px"
      />
      <el-table-column label="单据状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_PRODUCT_SALES_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、提交、删除 -->
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-product-sales:update']"
            v-if="scope.row.status === MesWmProductSalesStatusEnum.PREPARE"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-product-sales:delete']"
            v-if="scope.row.status === MesWmProductSalesStatusEnum.PREPARE"
          >
            删除
          </el-button>
          <!-- 待拣货：拣货、取消 -->
          <el-button
            link
            type="success"
            @click="handleForm('stock', scope.row.id)"
            v-hasPermi="['mes:wm-product-sales:stock']"
            v-if="scope.row.status === MesWmProductSalesStatusEnum.APPROVING"
          >
            拣货
          </el-button>
          <!-- 待填写运单：填写运单、取消 -->
          <el-button
            link
            type="warning"
            @click="handleForm('shipping', scope.row.id)"
            v-hasPermi="['mes:wm-product-sales:shipping']"
            v-if="scope.row.status === MesWmProductSalesStatusEnum.SHIPPING"
          >
            填写运单
          </el-button>
          <!-- 待出库：执行出库、取消 -->
          <el-button
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm-product-sales:finish']"
            v-if="scope.row.status === MesWmProductSalesStatusEnum.APPROVED"
          >
            执行出库
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm-product-sales:cancel']"
            v-if="
              [
                MesWmProductSalesStatusEnum.CONFIRMED,
                MesWmProductSalesStatusEnum.APPROVING,
                MesWmProductSalesStatusEnum.SHIPPING,
                MesWmProductSalesStatusEnum.APPROVED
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
  <ProductSalesForm ref="formRef" @success="handleRefresh" />
</template>
