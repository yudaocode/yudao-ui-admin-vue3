<!--
  MES 库存弹窗选择器（支持单选/多选）

  Props:
    multiple       — true 多选（checkbox），false 单选（radio）；默认 true
    itemId         — 按物料 ID 过滤库存（可选）
    batchId        — 按批次 ID 过滤库存（可选）
    warehouseId    — 按仓库 ID 过滤库存（可选）
    virtualFilter  — 虚拟线边仓过滤模式：'exclude' 排除虚拟仓（默认），'only' 只看虚拟仓，'all' 不过滤
  Events:
    selected(rows: MesWmMaterialStockRespVO[]) — 确认选择后触发，单选时数组长度为 1
  Expose:
    open(selectedIds?: number[]) — 打开弹窗，可传入已选 ID 用于预选高亮
-->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { MesMdItemTypeRespVO } from '@/api/mes/md/item/type'
import type {
  MesWmMaterialStockPageReqVO,
  MesWmMaterialStockRespVO
} from '@/api/mes/wm/material-stock'

import { getMaterialStockPage } from '@/api/mes/wm/material-stock'
import { dateColumnFormatter } from '@/utils/date'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { MdItemTypeTree } from '@/views/mes/md/item/type/components'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import {
  WmWarehouseAreaSelect,
  WmWarehouseLocationSelect,
  WmWarehouseSelect
} from '@/views/mes/wm/warehouse/components'

defineOptions({ name: 'WmMaterialStockSelectDialog' })

const props = withDefaults(
  defineProps<{
    multiple?: boolean // true 多选（checkbox），false 单选（radio）
    itemId?: number // 按物料 ID 过滤
    batchId?: number // 按批次 ID 过滤
    warehouseId?: number // 按仓库 ID 过滤
    virtualFilter?: 'exclude' | 'only' | 'all' // 虚拟仓过滤：'exclude' 排除（默认），'only' 只看，'all' 不过滤
  }>(),
  {
    multiple: true,
    virtualFilter: 'exclude'
  }
)

const message = useMessage()
const emit = defineEmits<{
  selected: [rows: MesWmMaterialStockRespVO[]]
}>()

const dialogVisible = ref(false)
const loading = ref(false)
const list = ref<MesWmMaterialStockRespVO[]>([])
const total = ref(0)

// ==================== 选中状态 ====================

const tableRef = ref<TableInstance>()
const typeTreeRef = ref<InstanceType<typeof MdItemTypeTree>>()
const selectedRows = ref<MesWmMaterialStockRespVO[]>([]) // 多选模式：选中行
const selectedRadioId = ref<number>() // 单选模式：选中 ID
const currentRadioRow = ref<MesWmMaterialStockRespVO>() // 单选模式：选中行对象
const preSelectedIds = ref<number[]>([]) // 打开弹窗时传入的已选 ID

/** 多选：checkbox 变化 */
function handleSelectionChange(rows: MesWmMaterialStockRespVO[]) {
  if (props.multiple) {
    selectedRows.value = rows
  }
}

/** 单选：radio 变化 */
function handleRadioChange(row: MesWmMaterialStockRespVO) {
  currentRadioRow.value = row
}

/** 单击行：单选模式下点击整行即选中（降低操作成本），多选不处理（避免和 dblclick 冲突） */
function handleRowClick(row: MesWmMaterialStockRespVO) {
  if (props.multiple) {
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
}

/** 双击行：多选模式切换勾选，单选模式直接确认 */
function handleRowDblClick(row: MesWmMaterialStockRespVO) {
  if (props.multiple) {
    tableRef.value?.toggleRowSelection(row)
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
  confirmSelect()
}

// ==================== 分类树 ====================

/** 点击分类树节点，按分类筛选（支持取消选中） */
function handleNodeClick(data: MesMdItemTypeRespVO | undefined) {
  queryParams.itemTypeId = data?.id
  handleQuery()
}

// ==================== 库存查询 ====================

const queryParams = reactive<MesWmMaterialStockPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  itemTypeId: undefined,
  itemId: undefined,
  vendorId: undefined,
  batchCode: undefined,
  batchId: undefined,
  warehouseId: undefined,
  locationId: undefined,
  areaId: undefined,
  frozen: false, // 默认只查未冻结
  virtualFilter: undefined // 虚拟仓过滤：exclude / only，由后端处理
})

/** 仓库切换时清空库区、库位 */
function handleWarehouseChange() {
  queryParams.locationId = undefined
  queryParams.areaId = undefined
}

/** 库区切换时清空库位 */
function handleLocationChange() {
  queryParams.areaId = undefined
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMaterialStockPage(queryParams)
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

/** 重置搜索条件（同步清除左侧树高亮和搜索词） */
function handleReset() {
  queryParams.itemTypeId = undefined
  queryParams.itemId = props.itemId // 保持 props 传入的物料过滤
  queryParams.vendorId = undefined
  queryParams.batchCode = undefined
  queryParams.batchId = props.batchId // 保持 props 传入的批次过滤
  queryParams.warehouseId = props.warehouseId // 保持 props 传入的仓库过滤
  queryParams.virtualFilter = props.virtualFilter === 'all' ? undefined : props.virtualFilter
  queryParams.locationId = undefined
  queryParams.areaId = undefined
  typeTreeRef.value?.reset()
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

// ==================== 打开弹窗 ====================

/** 打开弹窗，可传入已选 ID 用于预选高亮 */
async function open(selectedIds?: number[]) {
  dialogVisible.value = true
  // 重置查询条件 + 页码，避免二次打开继承上次过滤上下文
  queryParams.itemTypeId = undefined
  queryParams.vendorId = undefined
  queryParams.batchCode = undefined
  queryParams.locationId = undefined
  queryParams.areaId = undefined
  queryParams.pageNo = 1
  // 固定过滤条件（从 props 传入）
  queryParams.itemId = props.itemId
  queryParams.batchId = props.batchId
  queryParams.warehouseId = props.warehouseId
  queryParams.virtualFilter = props.virtualFilter === 'all' ? undefined : props.virtualFilter
  // 默认只查未冻结
  queryParams.frozen = false
  // 重置分类树（清高亮 + 清搜索词）
  typeTreeRef.value?.reset()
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

// ==================== 预过滤提示 ====================

const alertTitle = computed(() => {
  const parts: string[] = []
  if (props.batchId != null) {
    parts.push('批次')
  }
  if (props.warehouseId != null) {
    parts.push('仓库')
  }
  if (props.virtualFilter === 'only') {
    parts.push('只看虚拟仓')
  }
  return `已按${parts.join('/')}预过滤`
}) // 拼装 el-alert 提示文字

const showAlert = computed(() => {
  return props.batchId != null || props.warehouseId != null || props.virtualFilter === 'only'
})

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog title="库存物资选择" v-model="dialogVisible" width="80%">
    <el-row :gutter="20">
      <!-- 左侧：分类树 -->
      <el-col :span="4" :xs="24">
        <ContentWrap class="h-1/1">
          <MdItemTypeTree ref="typeTreeRef" @node-click="handleNodeClick" />
        </ContentWrap>
      </el-col>
      <!-- 右侧：搜索 + 表格 -->
      <el-col :span="20" :xs="24">
        <!-- 预过滤提示 -->
        <ContentWrap>
          <el-alert
            v-if="showAlert"
            :title="alertTitle"
            type="info"
            :closable="false"
            show-icon
            class="!mb-10px"
          />
          <el-form :inline="true" :model="queryParams" label-width="68px">
            <el-form-item label="物料">
              <MdItemSelect v-model="queryParams.itemId" class="!w-220px" />
            </el-form-item>
            <el-form-item label="供应商">
              <MdVendorSelect v-model="queryParams.vendorId" class="!w-220px" />
            </el-form-item>
            <el-form-item label="批次号">
              <el-input
                v-model="queryParams.batchCode"
                placeholder="请输入批次号"
                clearable
                @keyup.enter="handleQuery"
                class="!w-220px"
              />
            </el-form-item>
            <el-form-item label="仓库">
              <WmWarehouseSelect
                v-model="queryParams.warehouseId"
                @change="handleWarehouseChange"
                class="!w-220px"
              />
            </el-form-item>
            <el-form-item label="库区">
              <WmWarehouseLocationSelect
                v-model="queryParams.locationId"
                :warehouse-id="queryParams.warehouseId"
                @change="handleLocationChange"
                class="!w-220px"
              />
            </el-form-item>
            <el-form-item label="库位">
              <WmWarehouseAreaSelect
                v-model="queryParams.areaId"
                :location-id="queryParams.locationId"
                class="!w-220px"
              />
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
            <el-table-column label="产品物料编码" align="center" prop="itemCode" min-width="120" />
            <el-table-column label="产品物料名称" align="center" prop="itemName" min-width="140" />
            <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
            <el-table-column label="单位" align="center" prop="unitMeasureName" min-width="80" />
            <el-table-column label="入库批次号" align="center" prop="batchCode" min-width="120" />
            <el-table-column label="仓库" align="center" prop="warehouseName" min-width="100" />
            <el-table-column label="库区" align="center" prop="locationName" min-width="100" />
            <el-table-column label="库位" align="center" prop="areaName" min-width="100" />
            <el-table-column label="在库数量" align="center" prop="quantity" min-width="100" />
            <el-table-column
              label="入库日期"
              align="center"
              prop="receiptTime"
              :formatter="dateColumnFormatter"
              width="180px"
            />
          </el-table>
          <!-- 分页 -->
          <Pagination
            :total="total"
            v-model:page="queryParams.pageNo"
            v-model:limit="queryParams.pageSize"
            @pagination="handleRefresh"
          />
        </ContentWrap>
      </el-col>
    </el-row>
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
