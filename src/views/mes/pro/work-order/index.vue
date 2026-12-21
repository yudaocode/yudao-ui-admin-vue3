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
  } catch {
    return
  }
  await cancelWorkOrder(id)
  message.success('工单已取消')
  await handleRefresh()
}

/** 删除生产工单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteWorkOrder(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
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
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportWorkOrder(queryParams)
    download.excel(data, '生产工单.xls')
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
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="工单编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入工单编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="工单名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入工单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="来源单据" prop="orderSourceCode">
        <ElInput
          v-model="queryParams.orderSourceCode"
          placeholder="请输入来源单据编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="产品" prop="productId">
        <MdItemSelect v-model="queryParams.productId" placeholder="请选择产品" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="客户" prop="clientId">
        <MdClientSelect v-model="queryParams.clientId" placeholder="请选择客户" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="工单类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择工单类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_WORK_ORDER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="需求日期" prop="requestDate">
        <ElDatePicker
          v-model="queryParams.requestDate"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:pro-work-order:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:pro-work-order:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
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
      row-key="id"
      default-expand-all
      :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
    >
      <ElTableColumn label="工单编码" prop="code" width="220" fixed="left">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="工单名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="工单类型" align="center" prop="type" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_WORK_ORDER_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="工单来源" align="center" prop="orderSourceType" width="100">
        <template #default="scope">
          <DictTag
            :type="DICT_TYPE.MES_PRO_WORK_ORDER_SOURCE_TYPE"
            :value="scope.row.orderSourceType"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="来源单据编号" align="center" prop="orderSourceCode" width="140" />
      <ElTableColumn label="产品编码" align="center" prop="productCode" width="120" />
      <ElTableColumn label="产品名称" align="center" prop="productName" min-width="120" />
      <ElTableColumn label="规格型号" align="center" prop="productSpecification" width="120" />
      <ElTableColumn label="单位" align="center" prop="unitMeasureName" width="80" />
      <ElTableColumn label="工单数量" align="center" prop="quantity" width="100" />
      <ElTableColumn label="已生产数量" align="center" prop="quantityProduced" width="100" />
      <ElTableColumn label="客户编码" align="center" prop="clientCode" width="120" />
      <ElTableColumn label="客户名称" align="center" prop="clientName" width="120" />
      <ElTableColumn
        label="需求日期"
        align="center"
        prop="requestDate"
        :formatter="dateColumnFormatter"
        width="180"
      />
      <ElTableColumn label="工单状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_WORK_ORDER_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" align="center" width="200" fixed="right">
        <template #default="scope">
          <!-- 草稿状态：编辑、确认、删除 -->
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:pro-work-order:update']"
            v-if="scope.row.status === MesProWorkOrderStatusEnum.PREPARE"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:pro-work-order:delete']"
            v-if="scope.row.status === MesProWorkOrderStatusEnum.PREPARE"
          >
            删除
          </ElButton>
          <!-- 已确认 + 自行生产：新增子工单 -->
          <ElButton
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
          </ElButton>
          <!-- 已确认状态：完成、取消 -->
          <ElButton
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:pro-work-order:update']"
            v-if="scope.row.status === MesProWorkOrderStatusEnum.CONFIRMED"
          >
            完成
          </ElButton>
          <ElButton
            link
            type="warning"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:pro-work-order:update']"
            v-if="scope.row.status === MesProWorkOrderStatusEnum.CONFIRMED"
          >
            取消
          </ElButton>
          <!-- 工单条码 -->
          <!-- TODO @芋艿：这里应该是打印；后面在跟进把 -->
          <ElButton
            link
            type="primary"
            @click="handleBarcode(scope.row)"
            v-hasPermi="['mes:pro-work-order:query']"
          >
            条码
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
  <WorkOrderForm ref="formRef" @success="handleRefresh" />
  <!-- 条码详情弹窗 -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
