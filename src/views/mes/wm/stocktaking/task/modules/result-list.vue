<!-- MES 盘点任务结果列表子组件 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmStockTakingTaskLineRespVO } from '@/api/mes/wm/stocktaking/task/line'
import type {
  MesWmStockTakingTaskResultPageReqVO,
  MesWmStockTakingTaskResultRespVO,
  MesWmStockTakingTaskResultSaveReqVO
} from '@/api/mes/wm/stocktaking/task/result'

import { getSimpleStockTakingTaskLineList } from '@/api/mes/wm/stocktaking/task/line'
import {
  createStockTakingResult,
  deleteStockTakingResult,
  getStockTakingResult,
  getStockTakingResultPage,
  updateStockTakingResult
} from '@/api/mes/wm/stocktaking/task/result'
import { MdItemSelect } from '@/views/mes/md/item/components'
import {
  WmWarehouseAreaSelect,
  WmWarehouseLocationSelect,
  WmWarehouseSelect
} from '@/views/mes/wm/warehouse/components'

defineOptions({ name: 'StockTakingTaskResultList' })

const props = defineProps<{
  taskId: number
  formType?: string
}>()

const { t } = useI18n()
const message = useMessage()

const isReadOnly = computed(() => props.formType === 'detail')
const isExecute = computed(() => props.formType === 'execute') // 是否执行盘点模式
// 字段是否禁用：执行盘点模式下，新增时选择了盘点清单后，自动带出的字段禁用
const isFieldsDisabled = computed(
  () => isExecute.value && dialogFormType.value === 'create' && !!formData.value.lineId
)

const loading = ref(false)
const list = ref<MesWmStockTakingTaskResultRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmStockTakingTaskResultPageReqVO>({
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
    const data = await getStockTakingResultPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除盘点结果 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteStockTakingResult(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

const dialogVisible = ref(false)
const formLoading = ref(false)
const title = computed(() => (dialogFormType.value === 'update' ? '编辑盘点结果' : '新增盘点结果'))
const dialogFormType = ref('') // 表单的类型：create - 新增；update - 修改
const taskLineList = ref<MesWmStockTakingTaskLineRespVO[]>([])
const defaultData: Partial<MesWmStockTakingTaskResultRespVO> = {
  id: undefined,
  taskId: undefined,
  lineId: undefined,
  materialStockId: undefined,
  itemId: undefined,
  batchId: undefined,
  batchCode: undefined,
  warehouseId: undefined,
  locationId: undefined,
  areaId: undefined,
  takingQuantity: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmStockTakingTaskResultRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  warehouseId: [{ required: true, message: '仓库不能为空', trigger: 'change' }],
  locationId: [{ required: true, message: '库区不能为空', trigger: 'change' }],
  areaId: [{ required: true, message: '库位不能为空', trigger: 'change' }],
  takingQuantity: [{ required: true, message: '盘点数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单弹窗 */
async function handleForm(id?: number) {
  dialogVisible.value = true
  dialogFormType.value = id ? 'update' : 'create'
  resetForm()
  // 执行盘点模式下，加载盘点清单列表
  if (isExecute.value) {
    formLoading.value = true
    try {
      taskLineList.value = await getSimpleStockTakingTaskLineList(props.taskId)
    } finally {
      formLoading.value = false
    }
  }
  // 编辑模式下，加载盘点结果数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getStockTakingResult(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      taskId: props.taskId
    } as MesWmStockTakingTaskResultSaveReqVO
    if (dialogFormType.value === 'create') {
      await createStockTakingResult(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateStockTakingResult(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 仓库变化时清空库区和库位 */
function handleWarehouseChange() {
  formData.value.locationId = undefined
  formData.value.areaId = undefined
}

/** 库区变化时清空库位 */
function handleLocationChange() {
  formData.value.areaId = undefined
}

/** 盘点清单行变化 */
function handleLineChange(lineId: number) {
  const line = taskLineList.value.find((item) => item.id === lineId)
  if (!line) {
    return
  }
  formData.value.materialStockId = line.materialStockId ?? undefined
  formData.value.itemId = line.itemId ?? undefined
  formData.value.batchId = line.batchId ?? undefined
  formData.value.batchCode = line.batchCode ?? undefined
  formData.value.warehouseId = line.warehouseId ?? undefined
  formData.value.locationId = line.locationId ?? undefined
  formData.value.areaId = line.areaId ?? undefined
}

/** 清除盘点清单选择 */
function handleLineClear() {
  formData.value.materialStockId = undefined
  formData.value.itemId = undefined
  formData.value.batchId = undefined
  formData.value.batchCode = undefined
  formData.value.warehouseId = undefined
  formData.value.locationId = undefined
  formData.value.areaId = undefined
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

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
    <!-- 新增按钮 -->
    <el-button
      v-if="!isReadOnly"
      v-hasPermi="['mes:wm-stock-taking-task:update']"
      type="primary"
      plain
      @click="handleForm()"
      class="mb-10px"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 新增
    </el-button>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <el-table-column label="产品物料编码" align="center" prop="itemCode" min-width="140" />
      <el-table-column label="产品物料名称" align="center" prop="itemName" min-width="160" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位名称" align="center" prop="unitMeasureName" width="90" />
      <el-table-column label="仓库" align="center" prop="warehouseName" min-width="120" />
      <el-table-column label="库区" align="center" prop="locationName" min-width="120" />
      <el-table-column label="库位" align="center" prop="areaName" min-width="120" />
      <el-table-column label="数量" align="center" prop="quantity" min-width="120" />
      <el-table-column label="盘点数量" align="center" prop="takingQuantity" min-width="120" />
      <el-table-column v-if="!isReadOnly" label="操作" align="center" width="160" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm(scope.row.id)">编辑</el-button>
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

  <!-- 新增/编辑弹窗 -->
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <!-- 执行盘点模式：选择盘点清单行（可选，选择后自动带出信息） -->
      <el-row>
        <el-col :span="24">
          <el-form-item label="盘点清单" prop="lineId">
            <el-select
              v-model="formData.lineId"
              placeholder="请选择盘点清单（可选）"
              class="!w-full"
              clearable
              :disabled="dialogFormType !== 'create'"
              @change="handleLineChange"
              @clear="handleLineClear"
            >
              <el-option
                v-for="line in taskLineList"
                :key="line.id"
                :label="`${line.itemCode} - ${line.itemName} (${line.warehouseName}${line.locationName ? ' / ' + line.locationName : ''}${line.areaName ? ' / ' + line.areaName : ''})`"
                :value="line.id!"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <!-- 物料、批次编码、盘点数量 -->
      <el-row>
        <el-col :span="8">
          <el-form-item label="物料" prop="itemId">
            <MdItemSelect
              v-model="formData.itemId"
              placeholder="请选择物料"
              :disabled="isFieldsDisabled"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="批次编码" prop="batchCode">
            <el-input
              v-model="formData.batchCode"
              placeholder="请输入批次编码"
              :disabled="isFieldsDisabled"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="盘点数量" prop="takingQuantity">
            <el-input-number
              v-model="formData.takingQuantity"
              :precision="2"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <!-- 仓库、库区、库位（递归选择） -->
      <el-row>
        <el-col :span="8">
          <el-form-item label="仓库" prop="warehouseId">
            <WmWarehouseSelect
              v-model="formData.warehouseId"
              placeholder="请选择仓库"
              :disabled="isFieldsDisabled"
              @change="handleWarehouseChange"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8" v-if="formData.warehouseId">
          <el-form-item label="库区" prop="locationId">
            <WmWarehouseLocationSelect
              v-model="formData.locationId"
              :warehouse-id="formData.warehouseId"
              placeholder="请选择库区"
              :disabled="isFieldsDisabled"
              @change="handleLocationChange"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8" v-if="formData.locationId">
          <el-form-item label="库位" prop="areaId">
            <WmWarehouseAreaSelect
              v-model="formData.areaId"
              :location-id="formData.locationId"
              placeholder="请选择库位"
              :disabled="isFieldsDisabled"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
