<!--
  MES 装箱单弹窗选择器（支持单选/多选）

  Props:
    multiple — true 多选（checkbox），false 单选（radio）；默认 true
  Events:
    selected(rows: MesWmPackageRespVO[]) — 确认选择后触发，单选时数组长度为 1
  Expose:
    open(selectedIds?: number[]) — 打开弹窗，可传入已选 ID 用于预选高亮
-->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { MesWmPackagePageReqVO, MesWmPackageRespVO } from '@/api/mes/wm/packages'

import { getPackagePage } from '@/api/mes/wm/packages'
import { DICT_TYPE, MesWmPackageStatusEnum } from '@/utils/constants'
import { dateColumnFormatter } from '@/utils/date'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { UserSelectV2 } from '@/views/system/user/components'

defineOptions({ name: 'WmPackageSelectDialog' })

const props = withDefaults(
  defineProps<{
    multiple?: boolean // true 多选（checkbox），false 单选（radio）
    excludeId?: number // 排除的 ID（避免选择自己作为父箱）
    childableOnly?: boolean // 只展示可作为子箱的装箱单（无父箱 + 已完成状态）
  }>(),
  {
    multiple: true,
    childableOnly: false
  }
)

const message = useMessage()
const emit = defineEmits<{
  selected: [rows: MesWmPackageRespVO[]]
}>()

const dialogVisible = ref(false)
const loading = ref(false)
const list = ref<MesWmPackageRespVO[]>([])
const total = ref(0)

const tableRef = ref<TableInstance>()
const selectedRows = ref<MesWmPackageRespVO[]>([]) // 多选模式：选中行
const selectedRadioId = ref<number>() // 单选模式：选中 ID
const currentRadioRow = ref<MesWmPackageRespVO>() // 单选模式：选中行对象
const preSelectedIds = ref<number[]>([]) // 打开弹窗时传入的已选 ID

/** 多选：checkbox 变化 */
function handleSelectionChange(rows: MesWmPackageRespVO[]) {
  if (props.multiple) {
    selectedRows.value = rows
  }
}

/** 单选：radio 变化 */
function handleRadioChange(row: MesWmPackageRespVO) {
  currentRadioRow.value = row
}

/** 单击行：单选模式下点击整行即选中（降低操作成本），多选不处理（避免和 dblclick 冲突） */
function handleRowClick(row: MesWmPackageRespVO) {
  if (props.multiple) {
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
}

/** 双击行：多选模式切换勾选，单选模式直接确认 */
function handleRowDblClick(row: MesWmPackageRespVO) {
  if (props.multiple) {
    tableRef.value?.toggleRowSelection(row)
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
  confirmSelect()
}

const queryParams = reactive<MesWmPackagePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  salesOrderCode: undefined,
  clientId: undefined,
  inspectorUserId: undefined,
  parentId: undefined,
  status: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    // childableOnly 模式：注入固定过滤条件（无父箱 + 已完成状态）
    if (props.childableOnly) {
      queryParams.parentId = 0
      queryParams.status = MesWmPackageStatusEnum.FINISHED
    }
    const data = await getPackagePage(queryParams)
    // 过滤掉被排除的 ID（避免选择自己作为父箱）
    list.value = props.excludeId
      ? data.list.filter((item: MesWmPackageRespVO) => item.id !== props.excludeId)
      : data.list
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

/** 重置搜索条件（parentId / status 由 childableOnly prop 控制，不在此重置） */
function handleReset() {
  queryParams.code = undefined
  queryParams.salesOrderCode = undefined
  queryParams.clientId = undefined
  queryParams.inspectorUserId = undefined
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
  queryParams.salesOrderCode = undefined
  queryParams.clientId = undefined
  queryParams.inspectorUserId = undefined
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
  <Dialog title="装箱单选择" v-model="dialogVisible" width="80%">
    <ContentWrap>
      <el-alert
        v-if="childableOnly"
        title="仅展示可作为子箱的装箱单（无父箱 + 已完成）"
        type="info"
        :closable="false"
        show-icon
        class="!mb-10px"
      />
      <el-form :inline="true" :model="queryParams" label-width="100px">
        <el-form-item label="装箱单编号">
          <el-input
            v-model="queryParams.code"
            placeholder="请输入装箱单编号"
            clearable
            @keyup.enter="handleQuery"
            class="!w-220px"
          />
        </el-form-item>
        <el-form-item label="销售订单编号">
          <el-input
            v-model="queryParams.salesOrderCode"
            placeholder="请输入销售订单编号"
            clearable
            @keyup.enter="handleQuery"
            class="!w-220px"
          />
        </el-form-item>
        <el-form-item label="客户">
          <MdClientSelect v-model="queryParams.clientId" class="!w-220px" />
        </el-form-item>
        <el-form-item label="检查员">
          <UserSelectV2 v-model="queryParams.inspectorUserId" class="!w-220px" />
        </el-form-item>
        <el-form-item>
          <el-button @click="handleQuery">
            <Icon icon="ep:search" class="mr-5px" /> 搜索
          </el-button>
          <el-button @click="handleReset">
            <Icon icon="ep:refresh" class="mr-5px" /> 重置
          </el-button>
        </el-form-item>
      </el-form>
    </ContentWrap>
    <!-- 数据表格：单选 radio / 多选 checkbox 统一在一个 table 内 -->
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
        <el-table-column label="装箱单编号" align="center" prop="code" min-width="160" />
        <el-table-column
          label="装箱日期"
          align="center"
          prop="packageDate"
          :formatter="dateColumnFormatter"
          width="120"
        />
        <el-table-column
          label="销售订单编号"
          align="center"
          prop="salesOrderCode"
          min-width="140"
        />
        <el-table-column label="发票编号" align="center" prop="invoiceCode" min-width="120" />
        <el-table-column label="客户编码" align="center" prop="clientCode" min-width="100" />
        <el-table-column label="客户名称" align="center" prop="clientName" min-width="120" />
        <el-table-column label="箱长度" align="center" prop="length" width="80" />
        <el-table-column label="箱宽度" align="center" prop="width" width="80" />
        <el-table-column label="箱高度" align="center" prop="height" width="80" />
        <el-table-column label="尺寸单位" align="center" prop="sizeUnitName" width="90" />
        <el-table-column label="净重" align="center" prop="netWeight" width="80" />
        <el-table-column label="毛重" align="center" prop="grossWeight" width="80" />
        <el-table-column label="重量单位" align="center" prop="weightUnitName" width="90" />
        <el-table-column label="检查员" align="center" prop="inspectorName" min-width="100" />
        <el-table-column label="单据状态" align="center" prop="status" min-width="100">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.MES_WM_PACKAGE_STATUS" :value="scope.row.status" />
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
