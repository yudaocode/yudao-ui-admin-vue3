<!-- 库存台账列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesWmMaterialStockPageReqVO,
  MesWmMaterialStockRespVO
} from '@/api/mes/wm/material-stock'

import {
  exportMaterialStock,
  getMaterialStockPage,
  updateMaterialStockFrozen
} from '@/api/mes/wm/material-stock'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { MdItemTypeTree } from '@/views/mes/md/item/type/components'
import { BatchDetail } from '@/views/mes/wm/batch/components'
import { AreaForm } from '@/views/mes/wm/warehouse/area/components'
import { WmWarehouseLocationSelect, WmWarehouseSelect } from '@/views/mes/wm/warehouse/components'

defineOptions({ name: 'MesWmMaterialStock' })

const message = useMessage()

const loading = ref(true)
const list = ref<MesWmMaterialStockRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmMaterialStockPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  itemTypeId: undefined,
  itemId: undefined,
  batchCode: undefined,
  warehouseId: undefined,
  locationId: undefined,
  frozen: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const areaFormRef = ref<InstanceType<typeof AreaForm>>()
const batchDetailRef = ref<InstanceType<typeof BatchDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMaterialStockPage(queryParams)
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
  queryParams.itemTypeId = undefined
  handleQuery()
}

/** 仓库切换时清空库区 */
function handleWarehouseChange() {
  queryParams.locationId = undefined
}

/** 处理分类树节点点击 */
function handleTypeNodeClick(row: any) {
  queryParams.itemTypeId = row?.id
  handleQuery()
}

/** 处理冻结状态切换 */
async function handleFrozenChange(row: MesWmMaterialStockRespVO) {
  try {
    const text = row.frozen ? '冻结' : '解冻'
    await message.confirm('确认要"' + text + '"该库存记录吗?')
    await updateMaterialStockFrozen({ id: row.id, frozen: row.frozen })
    message.success(text + '成功')
  } catch {
    // 取消或失败时回滚
    row.frozen = !row.frozen
  }
}

/** 打开库位详情弹窗 */
function openAreaDetail(areaId: number) {
  areaFormRef.value?.open('detail', areaId)
}

/** 打开批次详情弹窗 */
function openBatchDetail(batchId: number) {
  batchDetailRef.value?.open(batchId)
}

/** 导出库存台账 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportMaterialStock(queryParams)
    download.excel(data, '库存台账.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
})
</script>

<template>
  <DocAlert
    title="【仓库】批次管理、库存现有量、库存事务"
    url="https://doc.iocoder.cn/mes/wm/stock/"
  />

  <el-row :gutter="20">
    <!-- 左侧分类树 -->
    <el-col :span="4" :xs="24">
      <ContentWrap class="h-1/1">
        <MdItemTypeTree @node-click="handleTypeNodeClick" />
      </ContentWrap>
    </el-col>
    <el-col :span="20" :xs="24">
      <!-- 搜索 -->
      <ContentWrap>
        <el-form
          class="-mb-15px"
          :model="queryParams"
          ref="queryFormRef"
          :inline="true"
          label-width="68px"
        >
          <el-form-item label="物料" prop="itemId">
            <MdItemSelect v-model="queryParams.itemId" placeholder="请选择物料" class="!w-240px" />
          </el-form-item>
          <el-form-item label="批次号" prop="batchCode">
            <el-input
              v-model="queryParams.batchCode"
              placeholder="请输入批次号"
              clearable
              @keyup.enter="handleQuery"
              class="!w-200px"
            />
          </el-form-item>
          <el-form-item label="仓库" prop="warehouseId">
            <WmWarehouseSelect
              v-model="queryParams.warehouseId"
              class="!w-200px"
              @change="handleWarehouseChange"
            />
          </el-form-item>
          <el-form-item label="库区" prop="locationId">
            <WmWarehouseLocationSelect
              v-model="queryParams.locationId"
              :warehouse-id="queryParams.warehouseId"
              class="!w-200px"
            />
          </el-form-item>
          <el-form-item label="是否冻结" prop="frozen">
            <el-select v-model="queryParams.frozen" placeholder="请选择" clearable class="!w-200px">
              <el-option :value="true" label="是" />
              <el-option :value="false" label="否" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button @click="handleQuery">
              <Icon icon="ep:search" class="mr-5px" /> 搜索
            </el-button>
            <el-button @click="handleReset">
              <Icon icon="ep:refresh" class="mr-5px" /> 重置
            </el-button>
            <el-button
              type="success"
              plain
              @click="handleExport"
              :loading="exportLoading"
              v-hasPermi="['mes:wm-material-stock:export']"
            >
              <Icon icon="ep:download" class="mr-5px" /> 导出
            </el-button>
          </el-form-item>
        </el-form>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap>
        <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
          <el-table-column label="产品物料编码" align="center" prop="itemCode" min-width="120" />
          <el-table-column label="产品物料名称" align="center" prop="itemName" min-width="140" />
          <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
          <el-table-column label="在库数量" align="center" prop="quantity" min-width="100" />
          <el-table-column label="单位" align="center" prop="unitMeasureName" min-width="80" />
          <el-table-column label="批次号" align="center" prop="batchCode" min-width="140">
            <template #default="scope">
              <el-button
                v-if="scope.row.batchId"
                link
                type="primary"
                @click="openBatchDetail(scope.row.batchId)"
              >
                {{ scope.row.batchCode }}
              </el-button>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="仓库" align="center" prop="warehouseName" min-width="100" />
          <el-table-column label="库区" align="center" prop="locationName" min-width="100" />
          <el-table-column label="库位" align="center" prop="areaName" min-width="100">
            <template #default="scope">
              <el-button
                v-if="scope.row.areaId"
                link
                type="primary"
                @click="openAreaDetail(scope.row.areaId)"
              >
                {{ scope.row.areaName }}
              </el-button>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column
            label="入库日期"
            align="center"
            prop="receiptTime"
            :formatter="dateColumnFormatter"
            width="180px"
          />
          <el-table-column label="冻结" align="center" prop="frozen" min-width="80">
            <template #default="scope">
              <el-switch
                v-model="scope.row.frozen"
                :active-value="true"
                :inactive-value="false"
                v-hasPermi="['mes:wm-material-stock:update']"
                @change="handleFrozenChange(scope.row)"
              />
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
    </el-col>
  </el-row>

  <!-- 库位详情弹窗 -->
  <AreaForm ref="areaFormRef" />

  <!-- 批次详情弹窗 -->
  <BatchDetail ref="batchDetailRef" />
</template>
