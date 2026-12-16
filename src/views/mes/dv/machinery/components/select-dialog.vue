<!--
  MES 设备弹窗选择器（支持单选/多选）
-->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { MesDvMachineryPageReqVO, MesDvMachineryRespVO } from '@/api/mes/dv/machinery'
import type { MesMdWorkshopRespVO } from '@/api/mes/md/workstation/workshop'

import { getMachineryPage } from '@/api/mes/dv/machinery'
import { getSimpleWorkshopList } from '@/api/mes/md/workstation/workshop'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

import { MachineryTypeTree } from '../type/components'

defineOptions({ name: 'DvMachinerySelectDialog' })

const props = withDefaults(
  defineProps<{
    multiple?: boolean // true 多选（checkbox），false 单选（radio）
  }>(),
  {
    multiple: true
  }
)

const message = useMessage()
const emit = defineEmits<{
  selected: [rows: MesDvMachineryRespVO[]]
}>()

const dialogVisible = ref(false)
const loading = ref(false)
const list = ref<MesDvMachineryRespVO[]>([])
const total = ref(0)

const tableRef = ref<TableInstance>()
const selectedRows = ref<MesDvMachineryRespVO[]>([]) // 多选模式：选中行
const selectedRadioId = ref<number>() // 单选模式：选中 ID
const currentRadioRow = ref<MesDvMachineryRespVO>() // 单选模式：选中行对象
const preSelectedIds = ref<number[]>([]) // 打开弹窗时传入的已选 ID

const workshopList = ref<MesMdWorkshopRespVO[]>([])

/** 多选：checkbox 变化 */
function handleSelectionChange(rows: MesDvMachineryRespVO[]) {
  if (props.multiple) {
    selectedRows.value = rows
  }
}

/** 单选：radio 变化 */
function handleRadioChange(row: MesDvMachineryRespVO) {
  currentRadioRow.value = row
}

/** 单击行：单选模式下点击整行即选中（降低操作成本），多选不处理（避免和 dblclick 冲突） */
function handleRowClick(row: MesDvMachineryRespVO) {
  if (props.multiple) {
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
}

/** 双击行：多选模式切换勾选，单选模式直接确认 */
function handleRowDblClick(row: MesDvMachineryRespVO) {
  if (props.multiple) {
    tableRef.value?.toggleRowSelection(row)
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
  confirmSelect()
}

const queryParams = reactive<MesDvMachineryPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  workshopId: undefined,
  machineryTypeId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMachineryPage(queryParams)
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
  queryParams.workshopId = undefined
  // 不重置 machineryTypeId，保持左侧树的选中状态
  handleQuery()
}

/** 处理分类树节点点击 */
function handleTypeNodeClick(row: any) {
  queryParams.machineryTypeId = row?.id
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
  queryParams.workshopId = undefined
  queryParams.machineryTypeId = undefined
  queryParams.pageNo = 1
  // 清空上一次的选中状态
  selectedRows.value = []
  selectedRadioId.value = undefined
  currentRadioRow.value = undefined
  preSelectedIds.value = selectedIds ?? []

  if (workshopList.value.length === 0) {
    workshopList.value = await getSimpleWorkshopList()
  }

  // 多选模式清空跨页缓存的勾选
  await nextTick()
  tableRef.value?.clearSelection()
  await handleRefresh()
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog title="设备选择" v-model="dialogVisible" width="80%">
    <el-row :gutter="20">
      <!-- 左侧分类树 -->
      <el-col :span="4" :xs="24">
        <ContentWrap class="h-1/1">
          <MachineryTypeTree @node-click="handleTypeNodeClick" />
        </ContentWrap>
      </el-col>
      <!-- 右侧设备数据 -->
      <el-col :span="20" :xs="24">
        <ContentWrap>
          <el-form :inline="true" :model="queryParams" label-width="85px">
            <el-form-item label="设备编码">
              <el-input
                v-model="queryParams.code"
                placeholder="请输入设备编码"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </el-form-item>
            <el-form-item label="设备名称">
              <el-input
                v-model="queryParams.name"
                placeholder="请输入设备名称"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </el-form-item>
            <el-form-item label="所属车间">
              <el-select
                v-model="queryParams.workshopId"
                placeholder="请选择所属车间"
                clearable
                class="!w-240px"
              >
                <el-option
                  v-for="item in workshopList"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                />
              </el-select>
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
            <el-table-column label="设备编码" align="center" prop="code" width="120" />
            <el-table-column label="设备名称" align="left" prop="name" min-width="120" />
            <el-table-column label="品牌" align="left" prop="brand" min-width="120" />
            <el-table-column label="规格型号" align="left" prop="specification" min-width="120" />
            <el-table-column label="所属车间" align="center" prop="workshopName" width="120" />
            <el-table-column label="设备状态" align="center" prop="status" width="100">
              <template #default="scope">
                <DictTag :type="DICT_TYPE.MES_DV_MACHINERY_STATUS" :value="scope.row.status" />
              </template>
            </el-table-column>
            <el-table-column
              label="创建时间"
              align="center"
              prop="createTime"
              :formatter="dateTimeColumnFormatter"
              width="160"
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
