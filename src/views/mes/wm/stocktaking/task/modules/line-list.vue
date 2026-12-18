<!-- 盘点任务盘点清单列表 -->
<script lang="ts" setup>
import type { MesWmMaterialStockRespVO } from '@/api/mes/wm/material-stock'
import type {
  MesWmStockTakingTaskLinePageReqVO,
  MesWmStockTakingTaskLineRespVO
} from '@/api/mes/wm/stocktaking/task/line'

import {
  createStockTakingTaskLine,
  deleteStockTakingTaskLine,
  getStockTakingTaskLinePage
} from '@/api/mes/wm/stocktaking/task/line'
import { DICT_TYPE } from '@/utils/constants'
import { WmMaterialStockSelectDialog } from '@/views/mes/wm/material-stock/components'

defineOptions({ name: 'StockTakingTaskLineList' })

const props = defineProps<{
  taskId: number
  formType?: string
}>()

const { t } = useI18n()
const message = useMessage()

const isReadOnly = computed(() => props.formType !== 'update')

const loading = ref(false)
const list = ref<MesWmStockTakingTaskLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmStockTakingTaskLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  taskId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  if (!props.taskId) {
    return
  }
  loading.value = true
  try {
    queryParams.taskId = props.taskId
    const data = await getStockTakingTaskLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除盘点清单行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteStockTakingTaskLine(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

const stockSelectDialogRef = ref<InstanceType<typeof WmMaterialStockSelectDialog>>()

/** 点击"添加物料"按钮，打开库存选择弹窗 */
function handleAdd() {
  stockSelectDialogRef.value?.open()
}

/** 库存选择确认回调：将选中的库存记录批量创建为盘点行 */
async function onStockSelected(rows: MesWmMaterialStockRespVO[]) {
  if (!rows || rows.length === 0) {
    return
  }
  loading.value = true
  try {
    // 逐条创建盘点行（映射库存记录 → 盘点行）
    for (const stock of rows) {
      const lineData = {
        taskId: props.taskId,
        materialStockId: stock.id,
        itemId: stock.itemId,
        batchId: stock.batchId,
        quantity: stock.quantity,
        warehouseId: stock.warehouseId,
        locationId: stock.locationId,
        areaId: stock.areaId
      }
      await createStockTakingTaskLine(lineData)
    }
    message.success(`成功添加 ${rows.length} 条盘点行`)
    await handleRefresh()
  } finally {
    loading.value = false
  }
}

/** 监听 taskId 变化 */
watch(
  () => props.taskId,
  () => {
    queryParams.pageNo = 1
    handleRefresh()
  },
  { immediate: true }
)

defineExpose({ handleRefresh })
</script>

<template>
  <div class="overflow-hidden">
    <!-- 添加物料按钮 -->
    <el-button
      v-if="!isReadOnly"
      v-hasPermi="['mes:wm-stock-taking-task:update']"
      type="primary"
      plain
      @click="handleAdd"
      class="mb-10px"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加物料
    </el-button>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <el-table-column label="物料编码" align="center" prop="itemCode" min-width="140" />
      <el-table-column label="物料名称" align="center" prop="itemName" min-width="160" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="90" />
      <el-table-column label="批次号" align="center" prop="batchCode" min-width="120" />
      <el-table-column label="在库数量" align="center" prop="quantity" width="120" />
      <el-table-column label="仓库" align="center" prop="warehouseName" min-width="120" />
      <el-table-column label="库区" align="center" prop="locationName" min-width="120" />
      <el-table-column label="库位" align="center" prop="areaName" min-width="120" />
      <el-table-column label="状态" align="center" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_STOCK_TAKING_LINE_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column v-if="!isReadOnly" label="操作" align="center" width="80" fixed="right">
        <template #default="scope">
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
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
  </div>

  <!-- 库存选择弹窗（多选模式） -->
  <WmMaterialStockSelectDialog
    ref="stockSelectDialogRef"
    :multiple="true"
    @selected="onStockSelected"
  />
</template>
