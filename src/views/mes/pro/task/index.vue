<!-- 生产排产列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesProWorkOrderPageReqVO, MesProWorkOrderRespVO } from '@/api/mes/pro/work-order'

import { getGanttTaskList } from '@/api/mes/pro/task'
import { getWorkOrderPage } from '@/api/mes/pro/work-order'
import { DICT_TYPE, MesProWorkOrderStatusEnum, MesProWorkOrderTypeEnum } from '@/utils/constants'
import { dateColumnFormatter } from '@/utils/date'
import { handleTree } from '@/utils/tree'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MdItemSelect } from '@/views/mes/md/item/components'

import { GanttChart } from './components'
import WorkOrderForm2 from './modules/schedule-form.vue'

defineOptions({ name: 'MesProTask' })

const { push } = useRouter()

const loading = ref(true)
const workOrderList = ref<MesProWorkOrderRespVO[]>([])
const total = ref(0)
const ganttTasks = ref<any[]>([])
const queryParams = reactive<MesProWorkOrderPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  orderSourceCode: undefined,
  productId: undefined,
  clientId: undefined,
  requestDate: undefined,
  status: MesProWorkOrderStatusEnum.CONFIRMED, // 固定筛选：只查询"已确认"的工单
  type: MesProWorkOrderTypeEnum.SELF // 固定筛选：只查询"自制"的工单
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof WorkOrderForm2>>()

/** 刷新列表：查询待排产工单，支持父子工单树形展示，甘特图预览按同一搜索条件刷新 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWorkOrderPage(queryParams)
    workOrderList.value = handleTree(data.list, 'id', 'parentId')
    total.value = data.total
  } finally {
    loading.value = false
  }
  await loadGanttPreview()
}

/** 加载甘特图预览数据 */
async function loadGanttPreview() {
  try {
    ganttTasks.value = await getGanttTaskList(queryParams)
  } catch {
    // 甘特图仅作预览，加载失败时清空，避免展示与当前筛选不符的旧数据
    ganttTasks.value = []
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
  queryParams.status = MesProWorkOrderStatusEnum.CONFIRMED
  queryParams.type = MesProWorkOrderTypeEnum.SELF
  handleQuery()
}

/** 打开排产表单：排产或查看详情 */
function handleForm(type: string, id: number) {
  formRef.value?.open(type, id)
}

/** 打开甘特图编辑页面 */
function openGanttEdit() {
  push({ name: 'MesProTaskGanttEdit' })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【生产】生产排产、工序流转卡"
    url="https://doc.iocoder.cn/mes/pro/schedule-card/"
  />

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
        <ElButton type="warning" plain @click="openGanttEdit">
          <Icon icon="ep:data-analysis" class="mr-5px" /> 甘特图编辑
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 甘特图预览 -->
  <ContentWrap title="排产甘特图">
    <GanttChart :tasks="ganttTasks" :readonly="true" :height="350" />
  </ContentWrap>

  <!-- 待排产工单列表 -->
  <ContentWrap title="待排产工单">
    <ElTable
      v-loading="loading"
      :data="workOrderList"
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
      <ElTableColumn label="调整数量" align="center" prop="quantityChanged" width="100" />
      <ElTableColumn label="已生产数量" align="center" prop="quantityProduced" width="100" />
      <ElTableColumn label="客户编码" align="center" prop="clientCode" width="120" />
      <ElTableColumn label="客户名称" align="center" prop="clientName" width="120" />
      <ElTableColumn
        label="需求日期"
        align="center"
        prop="requestDate"
        :formatter="dateColumnFormatter"
        width="120"
      />
      <ElTableColumn label="排产状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_WORK_ORDER_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="100" fixed="right">
        <template #default="scope">
          <ElButton
            v-if="scope.row.status === MesProWorkOrderStatusEnum.CONFIRMED"
            link
            type="primary"
            @click="handleForm('schedule', scope.row.id)"
            v-hasPermi="['mes:pro-task:create']"
          >
            排产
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

  <WorkOrderForm2 ref="formRef" @success="handleRefresh" />
</template>
