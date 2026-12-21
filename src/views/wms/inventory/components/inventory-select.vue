<!-- 库存选择器 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { WmsInventoryRespVO } from '@/api/wms/inventory'

import { getInventoryPage } from '@/api/wms/inventory'
import { formatQuantity } from '@/views/wms/utils'

/** 库存选择行 */
export interface InventorySelectRow extends WmsInventoryRespVO {
  price?: number // 单价
  availableQuantity?: number // 可用库存
}

defineOptions({ name: 'WmsInventorySelect' })

const props = defineProps<{
  warehouseId?: number
}>()

const emit = defineEmits<{
  change: [list: InventorySelectRow[]]
}>()

const message = useMessage()

const loading = ref(false)
const dialogVisible = ref(false)
const list = ref<InventorySelectRow[]>([])
const total = ref(0)
const selectedMap = ref<Map<string, InventorySelectRow>>(new Map()) // 跨页已选择库存
const disabledInventoryKeys = ref<Set<string>>(new Set()) // 已在业务明细中使用的库存
const tableRef = ref<TableInstance>()
const queryFormRef = ref<FormInstance>()
const queryParams = reactive(getDefaultQueryParams())

/** 获得默认的查询参数 */
function getDefaultQueryParams() {
  return {
    pageNo: 1,
    pageSize: 10,
    itemName: undefined as string | undefined,
    itemCode: undefined as string | undefined,
    skuName: undefined as string | undefined,
    skuCode: undefined as string | undefined
  }
}

/** 打开弹窗 */
async function open(selectedInventoryKeys: string[] = []) {
  if (!props.warehouseId) {
    message.warning('请先选择仓库')
    return
  }
  dialogVisible.value = true
  Object.assign(queryParams, getDefaultQueryParams())
  selectedMap.value = new Map()
  disabledInventoryKeys.value = new Set(selectedInventoryKeys)
  await nextTick()
  tableRef.value?.clearSelection()
  await handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const params = {
      ...queryParams,
      type: 'warehouse',
      warehouseId: props.warehouseId,
      onlyPositiveQuantity: true
    }
    const data = await getInventoryPage(params)
    list.value = data.list.map((inventory: WmsInventoryRespVO) => ({
      ...inventory,
      availableQuantity: inventory.quantity
    }))
    total.value = data.total
    await nextTick()
    applySelection()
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
  Object.assign(queryParams, getDefaultQueryParams())
  queryFormRef.value?.resetFields()
  handleRefresh()
}

/** 获得行唯一标识 */
function getRowKey(row: InventorySelectRow) {
  return `inventory-${row.id || `${row.skuId}-${row.warehouseId}`}`
}

/** 获得业务库存标识 */
function getInventoryKey(row: Pick<InventorySelectRow, 'skuId' | 'warehouseId'>) {
  return row.skuId && row.warehouseId ? `${row.skuId}-${row.warehouseId}` : undefined
}

/** 判断库存是否可选 */
function isRowSelectable(row: InventorySelectRow) {
  const key = getInventoryKey(row)
  return !key || !disabledInventoryKeys.value.has(key)
}

/** 恢复当前页选择状态 */
function applySelection() {
  const table = tableRef.value
  if (!table || selectedMap.value.size === 0) {
    return
  }
  list.value.forEach((row) => {
    if (selectedMap.value.has(getRowKey(row))) {
      table.toggleRowSelection(row, true)
    }
  })
}

/** 选择行变化 */
function handleSelectionChange(rows: InventorySelectRow[]) {
  const currentKeys = new Set(list.value.map((row) => getRowKey(row)))
  currentKeys.forEach((key) => selectedMap.value.delete(key))
  rows
    .filter((row) => isRowSelectable(row))
    .forEach((row) => selectedMap.value.set(getRowKey(row), row))
}

/** 双击行直接选择 */
function handleRowDblClick(row: InventorySelectRow) {
  if (!isRowSelectable(row)) {
    message.warning('该库存已添加')
    return
  }
  selectedMap.value.set(getRowKey(row), row)
  handleConfirm()
}

/** 确认选择 */
function handleConfirm() {
  const selectedList = Array.from(selectedMap.value.values()).filter((row) => isRowSelectable(row))
  if (selectedList.length === 0) {
    message.warning('请选择库存')
    return
  }
  emit('change', selectedList)
  dialogVisible.value = false
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :append-to-body="true"
    :scroll="true"
    max-height="calc(100vh - 220px)"
    title="库存选择"
    width="80%"
  >
    <ContentWrap>
      <ElForm
        ref="queryFormRef"
        :inline="true"
        :model="queryParams"
        class="-mb-15px"
        label-width="80px"
      >
        <ElFormItem label="商品名称" prop="itemName">
          <ElInput
            v-model="queryParams.itemName"
            class="!w-240px"
            clearable
            placeholder="请输入商品名称"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem label="商品编号" prop="itemCode">
          <ElInput
            v-model="queryParams.itemCode"
            class="!w-240px"
            clearable
            placeholder="请输入商品编号"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem label="规格名称" prop="skuName">
          <ElInput
            v-model="queryParams.skuName"
            class="!w-240px"
            clearable
            placeholder="请输入规格名称"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem label="规格编号" prop="skuCode">
          <ElInput
            v-model="queryParams.skuCode"
            class="!w-240px"
            clearable
            placeholder="请输入规格编号"
            @keyup.enter="handleQuery"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton @click="handleQuery">
            <Icon class="mr-5px" icon="ep:search" />
            搜索
          </ElButton>
          <ElButton @click="handleReset">
            <Icon class="mr-5px" icon="ep:refresh" />
            重置
          </ElButton>
        </ElFormItem>
      </ElForm>
    </ContentWrap>

    <ContentWrap class="!mb-0">
      <ElTable
        ref="tableRef"
        v-loading="loading"
        :data="list"
        :row-key="getRowKey"
        :show-overflow-tooltip="true"
        :stripe="true"
        border
        max-height="calc(100vh - 430px)"
        @row-dblclick="handleRowDblClick"
        @selection-change="handleSelectionChange"
      >
        <ElTableColumn
          :reserve-selection="true"
          :selectable="isRowSelectable"
          align="center"
          type="selection"
          width="50"
        />
        <ElTableColumn label="商品信息" min-width="220">
          <template #default="{ row }">
            <div>{{ row.itemName }}</div>
            <div v-if="row.itemCode" class="text-12px text-gray-500">
              商品编号：{{ row.itemCode }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="规格信息" min-width="220">
          <template #default="{ row }">
            <div>{{ row.skuName }}</div>
            <div v-if="row.skuCode" class="text-12px text-gray-500">
              规格编号：{{ row.skuCode }}
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="仓库" min-width="180">
          <template #default="{ row }">{{ row.warehouseName }}</template>
        </ElTableColumn>
        <ElTableColumn align="right" label="可用库存" width="130">
          <template #default="{ row }">
            {{ formatQuantity(row.availableQuantity) }}
          </template>
        </ElTableColumn>
      </ElTable>
      <div class="overflow-hidden">
        <Pagination
          v-model:limit="queryParams.pageSize"
          v-model:page="queryParams.pageNo"
          :total="total"
          @pagination="handleRefresh"
        />
      </div>
    </ContentWrap>

    <template #footer>
      <ElButton type="primary" @click="handleConfirm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
