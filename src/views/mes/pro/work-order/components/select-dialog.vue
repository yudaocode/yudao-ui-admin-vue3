<!--
  MES 生产工单弹窗选择器（支持单选/多选）

  Props:
    multiple — true 多选（checkbox），false 单选（radio）；默认 true
  Events:
    selected(rows: MesProWorkOrderRespVO[]) — 确认选择后触发，单选时数组长度为 1
  Expose:
    open(selectedIds?: number[]) — 打开弹窗，可传入已选 ID 用于预选高亮
-->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { MesProWorkOrderRespVO } from '@/api/mes/pro/work-order'

import { getWorkOrderPage } from '@/api/mes/pro/work-order'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { dateColumnFormatter } from '@/utils/date'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MdItemSelect } from '@/views/mes/md/item/components'

defineOptions({ name: 'ProWorkOrderSelectDialog' })

const props = withDefaults(
  defineProps<{
    multiple?: boolean // true 多选（checkbox），false 单选（radio）
    status?: number // 打开弹窗时的默认状态过滤（不传则不预设）
    type?: number // 工单类型过滤（不传则不限制）
  }>(),
  {
    multiple: true
  }
)

const message = useMessage()
const emit = defineEmits<{
  selected: [rows: MesProWorkOrderRespVO[]]
}>()

const dialogVisible = ref(false)
const loading = ref(false)
const list = ref<MesProWorkOrderRespVO[]>([])
const total = ref(0)

const tableRef = ref<TableInstance>()
const selectedRows = ref<MesProWorkOrderRespVO[]>([]) // 多选模式：选中行
const selectedRadioId = ref<number>() // 单选模式：选中 ID
const currentRadioRow = ref<MesProWorkOrderRespVO>() // 单选模式：选中行对象
const preSelectedIds = ref<number[]>([]) // 打开弹窗时传入的已选 ID

/** 多选：checkbox 变化 */
function handleSelectionChange(rows: MesProWorkOrderRespVO[]) {
  if (props.multiple) {
    selectedRows.value = rows
  }
}

/** 单选：radio 变化 */
function handleRadioChange(row: MesProWorkOrderRespVO) {
  currentRadioRow.value = row
}

/** 单击行：单选模式下点击整行即选中（降低操作成本），多选不处理（避免和 dblclick 冲突） */
function handleRowClick(row: MesProWorkOrderRespVO) {
  if (props.multiple) {
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
}

/** 双击行：多选模式切换勾选，单选模式直接确认 */
function handleRowDblClick(row: MesProWorkOrderRespVO) {
  if (props.multiple) {
    tableRef.value?.toggleRowSelection(row)
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
  confirmSelect()
}

const queryParams = reactive({
  pageNo: 1, // 页码
  pageSize: 10, // 每页条数
  code: undefined as string | undefined, // 工单编码
  name: undefined as string | undefined, // 工单名称
  productId: undefined as number | undefined, // 产品编号
  clientId: undefined as number | undefined, // 客户编号
  status: undefined as number | undefined, // 工单状态
  type: undefined as number | undefined // 工单类型
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWorkOrderPage(queryParams)
    list.value = data.list
    total.value = data.total
    await nextTick()
    applyPreSelection()
  } finally {
    loading.value = false
  }
}

/** 恢复预选状态（当前页可见范围内） */
function applyPreSelection() {
  if (preSelectedIds.value.length === 0) {
    return
  }
  if (props.multiple) {
    const table = tableRef.value
    if (!table) {
      return
    }
    list.value.forEach((row) => {
      if (preSelectedIds.value.includes(row.id)) {
        table.toggleRowSelection(row, true)
      }
    })
  } else {
    const match = list.value.find((row) => preSelectedIds.value.includes(row.id))
    if (match) {
      selectedRadioId.value = match.id
      currentRadioRow.value = match
    }
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.code = undefined
  queryParams.name = undefined
  queryParams.productId = undefined
  queryParams.clientId = undefined
  queryParams.status = props.status
  queryParams.type = props.type
  handleQuery()
}

/** 确认选择 */
function confirmSelect() {
  if (props.multiple) {
    if (selectedRows.value.length === 0) {
      message.warning('请至少选择一条数据')
      return
    }
    emit('selected', selectedRows.value)
  } else {
    if (!currentRadioRow.value) {
      message.warning('请选择一条数据')
      return
    }
    emit('selected', [currentRadioRow.value])
  }
  dialogVisible.value = false
}

/** 打开弹窗，可传入已选 ID 用于预选高亮 */
async function open(selectedIds?: number[]) {
  dialogVisible.value = true
  // 重置查询条件 + 页码，避免二次打开继承上次过滤上下文
  queryParams.code = undefined
  queryParams.name = undefined
  queryParams.productId = undefined
  queryParams.clientId = undefined
  queryParams.status = props.status
  queryParams.type = props.type
  queryParams.pageNo = 1
  // 清空上一次的选中状态
  selectedRows.value = []
  selectedRadioId.value = undefined
  currentRadioRow.value = undefined
  preSelectedIds.value = selectedIds ?? []
  // 多选模式清空跨页缓存的勾选
  await nextTick()
  tableRef.value?.clearSelection()
  await handleRefresh()
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog title="生产工单选择" v-model="dialogVisible" width="80%">
    <!-- 搜索 -->
    <ContentWrap>
      <el-alert
        v-if="type != null"
        :title="`仅展示【${getDictLabel(DICT_TYPE.MES_PRO_WORK_ORDER_TYPE, type)}】类型的工单`"
        type="info"
        :closable="false"
        show-icon
        class="!mb-10px"
      />
      <el-form :inline="true" :model="queryParams" label-width="80px">
        <el-form-item label="工单编码">
          <el-input
            v-model="queryParams.code"
            placeholder="请输入工单编码"
            clearable
            @keyup.enter="handleQuery"
            class="!w-240px"
          />
        </el-form-item>
        <el-form-item label="工单名称">
          <el-input
            v-model="queryParams.name"
            placeholder="请输入工单名称"
            clearable
            @keyup.enter="handleQuery"
            class="!w-240px"
          />
        </el-form-item>
        <el-form-item label="产品">
          <MdItemSelect v-model="queryParams.productId" placeholder="请选择产品" class="!w-240px" />
        </el-form-item>
        <el-form-item label="客户">
          <MdClientSelect
            v-model="queryParams.clientId"
            placeholder="请选择客户"
            class="!w-240px"
          />
        </el-form-item>
        <el-form-item label="工单状态">
          <el-select
            v-model="queryParams.status"
            placeholder="请选择状态"
            clearable
            class="!w-240px"
          >
            <el-option
              v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_WORK_ORDER_STATUS)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button @click="handleQuery"><Icon icon="ep:search" />搜索</el-button>
          <el-button @click="handleReset"><Icon icon="ep:refresh" />重置</el-button>
        </el-form-item>
      </el-form>
    </ContentWrap>
    <!-- 列表 -->
    <ContentWrap>
      <el-table
        ref="tableRef"
        v-loading="loading"
        :data="list"
        :stripe="true"
        :show-overflow-tooltip="true"
        row-key="id"
        :highlight-current-row="!multiple"
        @selection-change="handleSelectionChange"
        @row-click="handleRowClick"
        @row-dblclick="handleRowDblClick"
      >
        <!-- 多选：checkbox（reserve-selection 保证跨页勾选不丢失） -->
        <el-table-column
          v-if="multiple"
          type="selection"
          :reserve-selection="true"
          width="50"
          align="center"
        />
        <!-- 单选：radio -->
        <el-table-column v-else width="50" align="center">
          <template #default="{ row }">
            <el-radio
              v-model="selectedRadioId"
              :value="row.id"
              class="radio-no-label"
              @change="handleRadioChange(row)"
            />
          </template>
        </el-table-column>
        <el-table-column label="工单编码" align="center" prop="code" width="180" />
        <el-table-column label="工单名称" align="center" prop="name" min-width="200" />
        <el-table-column label="工单来源" align="center" prop="orderSourceType" width="100">
          <template #default="scope">
            <DictTag
              :type="DICT_TYPE.MES_PRO_WORK_ORDER_SOURCE_TYPE"
              :value="scope.row.orderSourceType"
            />
          </template>
        </el-table-column>
        <el-table-column label="订单编号" align="center" prop="orderSourceCode" width="140" />
        <el-table-column label="产品编号" align="center" prop="productCode" width="120" />
        <el-table-column label="产品名称" align="center" prop="productName" min-width="200" />
        <el-table-column
          label="规格型号"
          align="center"
          prop="productSpecification"
          min-width="120"
        />
        <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
        <el-table-column label="工单数量" align="center" prop="quantity" width="100" />
        <el-table-column label="客户编码" align="center" prop="clientCode" width="120" />
        <el-table-column label="客户名称" align="center" prop="clientName" min-width="120" />
        <el-table-column label="工单状态" align="center" prop="status" width="100">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.MES_PRO_WORK_ORDER_STATUS" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column
          label="需求日期"
          align="center"
          prop="requestDate"
          :formatter="dateColumnFormatter"
          width="120"
        />
      </el-table>
      <Pagination
        :total="total"
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        @pagination="handleRefresh"
      />
    </ContentWrap>
    <template #footer>
      <el-button type="primary" @click="confirmSelect">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<style lang="scss" scoped>
/* 隐藏 radio 的 label 文字，只保留圆圈 */
.radio-no-label {
  :deep(.el-radio__label) {
    display: none;
  }
}
</style>
