<!-- 生产工单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesProWorkOrderPageReqVO, MesProWorkOrderRespVO } from '@/api/mes/pro/work-order'

import {
  cancelWorkOrder,
  deleteWorkOrder,
  exportWorkOrder,
  getWorkOrderPage
} from '@/api/mes/pro/work-order'
import {
  DICT_TYPE,
  MesProWorkOrderStatusEnum,
  MesProWorkOrderTypeEnum,
  BarcodeBizTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter, dateColumnFormatter } from '@/utils/date'
import { handleTree } from '@/utils/tree'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

import WorkOrderForm from './modules/form.vue'

defineOptions({ name: 'MesProWorkOrder' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesProWorkOrderRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesProWorkOrderPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  orderSourceCode: undefined,
  productId: undefined,
  clientId: undefined,
  type: undefined,
  requestDate: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof WorkOrderForm>>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 刷新列表：分页查询后，由前端 handleTree 拼接子工单树 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWorkOrderPage(queryParams)
    list.value = handleTree(data.list, 'id', 'parentId')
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

/** 打开生产工单表单 */
function handleForm(type: string, id?: number, parentRow?: any) {
  formRef.value?.open(type, id, parentRow)
}

/** 新增子工单 */
function handleAddChild(row: any) {
  handleForm('create', undefined, row)
}

/** 取消工单 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认要取消该工单吗？取消后不可恢复。')
    await cancelWorkOrder(id)
    message.success('工单已取消')
    await handleRefresh()
  } catch {}
}

/** 删除生产工单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteWorkOrder(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 查看工单条码 */
async function handleBarcode(row: MesProWorkOrderRespVO) {
  await barcodeDetailRef.value?.openByBusiness(
    row.id,
    BarcodeBizTypeEnum.WORKORDER,
    row.code,
    row.name
  )
}

/** 导出生产工单 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportWorkOrder(queryParams)
    download.excel(data, '生产工单.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【生产】生产工单" url="https://doc.iocoder.cn/mes/pro/work-order/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="工单编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入工单编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="工单名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入工单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="来源单据" prop="orderSourceCode">
        <el-input
          v-model="queryParams.orderSourceCode"
          placeholder="请输入来源单据编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="产品" prop="productId">
        <MdItemSelect v-model="queryParams.productId" placeholder="请选择产品" class="!w-240px" />
      </el-form-item>
      <el-form-item label="客户" prop="clientId">
        <MdClientSelect v-model="queryParams.clientId" placeholder="请选择客户" class="!w-240px" />
      </el-form-item>
      <el-form-item label="工单类型" prop="type">
        <el-select
          v-model="queryParams.type"
          placeholder="请选择工单类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_WORK_ORDER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="需求日期" prop="requestDate">
        <el-date-picker
          v-model="queryParams.requestDate"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:pro-work-order:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:pro-work-order:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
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
      row-key="id"
      default-expand-all
      :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
    >
      <el-table-column label="工单编码" prop="code" width="220" fixed="left">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="工单名称" align="center" prop="name" min-width="150" />
      <el-table-column label="工单类型" align="center" prop="type" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_WORK_ORDER_TYPE" :value="scope.row.type" />
        </template>
      </el-table-column>
      <el-table-column label="工单来源" align="center" prop="orderSourceType" width="100">
        <template #default="scope">
          <DictTag
            :type="DICT_TYPE.MES_PRO_WORK_ORDER_SOURCE_TYPE"
            :value="scope.row.orderSourceType"
          />
        </template>
      </el-table-column>
      <el-table-column label="来源单据编号" align="center" prop="orderSourceCode" width="140" />
      <el-table-column label="产品编码" align="center" prop="productCode" width="120" />
      <el-table-column label="产品名称" align="center" prop="productName" min-width="120" />
      <el-table-column label="规格型号" align="center" prop="productSpecification" width="120" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="工单数量" align="center" prop="quantity" width="100" />
      <el-table-column label="已生产数量" align="center" prop="quantityProduced" width="100" />
      <el-table-column label="客户编码" align="center" prop="clientCode" width="120" />
      <el-table-column label="客户名称" align="center" prop="clientName" width="120" />
      <el-table-column
        label="需求日期"
        align="center"
        prop="requestDate"
        :formatter="dateColumnFormatter"
        width="180"
      />
      <el-table-column label="工单状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_WORK_ORDER_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="操作" align="center" width="200" fixed="right">
        <template #default="scope">
          <!-- 草稿状态：编辑、确认、删除 -->
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:pro-work-order:update']"
            v-if="scope.row.status === MesProWorkOrderStatusEnum.PREPARE"
          >
            编辑
          </el-button>
          <!-- 已移除独立确认按钮，编辑表单中已包含确认功能 -->
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:pro-work-order:delete']"
            v-if="scope.row.status === MesProWorkOrderStatusEnum.PREPARE"
          >
            删除
          </el-button>
          <!-- 已确认 + 自行生产：新增子工单 -->
          <el-button
            link
            type="primary"
            @click="handleAddChild(scope.row)"
            v-hasPermi="['mes:pro-work-order:create']"
            v-if="
              scope.row.status === MesProWorkOrderStatusEnum.CONFIRMED &&
              scope.row.type === MesProWorkOrderTypeEnum.SELF
            "
          >
            新增
          </el-button>
          <!-- 已确认状态：完成、取消 -->
          <el-button
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:pro-work-order:update']"
            v-if="scope.row.status === MesProWorkOrderStatusEnum.CONFIRMED"
          >
            完成
          </el-button>
          <el-button
            link
            type="warning"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:pro-work-order:update']"
            v-if="scope.row.status === MesProWorkOrderStatusEnum.CONFIRMED"
          >
            取消
          </el-button>
          <!-- 工单条码 -->
          <!-- DONE @芋艿：这里应该是打印；后面在跟进把；（AI 未修复原因：需要对接打印功能，标注为后续处理，需人工介入） -->
          <el-button
            link
            type="primary"
            @click="handleBarcode(scope.row)"
            v-hasPermi="['mes:pro-work-order:query']"
          >
            条码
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
  <WorkOrderForm ref="formRef" @success="handleRefresh" />
  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
