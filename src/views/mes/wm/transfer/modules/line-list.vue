<!-- 转移单行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmMaterialStockRespVO } from '@/api/mes/wm/material-stock'
import type {
  MesWmTransferLineRespVO,
  MesWmTransferLineSaveReqVO
} from '@/api/mes/wm/transfer/line'

import { getMaterialStock } from '@/api/mes/wm/material-stock'
import {
  createTransferLine,
  deleteTransferLine,
  getTransferLine,
  getTransferLineList,
  updateTransferLine
} from '@/api/mes/wm/transfer/line'
import { BarcodeBizTypeEnum } from '@/utils/constants'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { PrinterLabel } from '@/views/mes/wm/barcode/components'
import { WmMaterialStockSelect } from '@/views/mes/wm/material-stock/components'
import {
  WmWarehouseAreaSelect,
  WmWarehouseLocationSelect,
  WmWarehouseSelect
} from '@/views/mes/wm/warehouse/components'

import TransferDetailForm from './detail-form.vue'
import TransferDetailList from './detail-list.vue'

defineOptions({ name: 'TransferLineList' })

const props = defineProps<{
  transferId: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))
const isStock = computed(() => props.formType === 'stock')

// ==================== 列表 ====================

const loading = ref(false)
const list = ref<MesWmTransferLineRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getTransferLineList(props.transferId)
  } finally {
    loading.value = false
  }
}

/** 删除转移单行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteTransferLine(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

// ==================== 添加/编辑表单 ====================

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const lineFormType = ref('')
const formData = ref<Partial<MesWmTransferLineRespVO>>({
  id: undefined,
  transferId: undefined,
  materialStockId: undefined,
  itemId: undefined,
  itemCode: undefined,
  itemName: undefined,
  specification: undefined,
  unitMeasureName: undefined,
  quantity: undefined,
  batchId: undefined,
  batchCode: undefined,
  fromWarehouseId: undefined,
  fromWarehouseName: undefined,
  fromLocationId: undefined,
  fromLocationName: undefined,
  fromAreaId: undefined,
  fromAreaName: undefined,
  remark: undefined
})
const formRules = reactive<FormRules>({
  materialStockId: [{ required: true, message: '请选择库存', trigger: 'change' }],
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '转移数量不能为空', trigger: 'blur' }],
  fromWarehouseId: [{ required: true, message: '移出仓库不能为空', trigger: 'change' }],
  fromLocationId: [{ required: true, message: '移出库区不能为空', trigger: 'change' }],
  fromAreaId: [{ required: true, message: '移出库位不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const quantityMax = ref<number | undefined>(undefined)

/** 库存选中回来，自动回填属性 */
function handleStockChange(stock: MesWmMaterialStockRespVO | undefined) {
  if (!stock) {
    formData.value.itemId = undefined
    formData.value.fromWarehouseId = undefined
    formData.value.fromLocationId = undefined
    formData.value.fromAreaId = undefined
    formData.value.batchId = undefined
    formData.value.batchCode = undefined
    formData.value.quantity = undefined
    quantityMax.value = undefined
    return
  }
  formData.value.itemId = stock.itemId
  formData.value.fromWarehouseId = stock.warehouseId
  formData.value.fromLocationId = stock.locationId
  formData.value.fromAreaId = stock.areaId
  formData.value.batchId = stock.batchId
  formData.value.batchCode = stock.batchCode
  formData.value.quantity = stock.quantity
  quantityMax.value = stock.quantity
}

/** 新增或编辑转移单行 */
async function handleForm(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '添加调拨物料' : '编辑调拨物料'
  lineFormType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getTransferLine(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
      // 编辑时：如果行关联了库存台账，查询当前在库量作为数量上限
      if (formData.value.materialStockId) {
        try {
          const stock = await getMaterialStock(formData.value.materialStockId)
          quantityMax.value = stock?.quantity
        } catch {
          // 台账记录可能已不存在，不限制上限
          quantityMax.value = undefined
        }
      }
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
  // 提交请求
  formLoading.value = true
  try {
    const data = {
      ...formData.value,
      transferId: props.transferId
    } as MesWmTransferLineSaveReqVO
    if (lineFormType.value === 'create') {
      await createTransferLine(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateTransferLine(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    transferId: undefined,
    materialStockId: undefined,
    itemId: undefined,
    itemCode: undefined,
    itemName: undefined,
    specification: undefined,
    unitMeasureName: undefined,
    quantity: undefined,
    batchId: undefined,
    batchCode: undefined,
    fromWarehouseId: undefined,
    fromWarehouseName: undefined,
    fromLocationId: undefined,
    fromLocationName: undefined,
    fromAreaId: undefined,
    fromAreaName: undefined,
    remark: undefined
  }
  quantityMax.value = undefined
  formRef.value?.resetFields()
}

// ==================== 展开行：上架明细 ====================

const detailListRefs = ref<Record<number, InstanceType<typeof TransferDetailList>>>({})

/** 缓存子组件 ref */
function setDetailListRef(lineId: number, el: any) {
  if (el) {
    detailListRefs.value[lineId] = el
  }
}

// ==================== 上架明细表单（LineList 层级持有） ====================

const detailFormRef = ref<InstanceType<typeof TransferDetailForm>>()

/** 上架：直接打开明细创建表单 */
function handleStock(lineId: number) {
  const row = list.value.find((r) => r.id === lineId)
  handleDetailForm(lineId, row?.itemId)
}

/** 新增或编辑上架明细 */
function handleDetailForm(lineId: number, itemId?: number, detailId?: number) {
  detailFormRef.value?.open(lineId, itemId, detailId)
}

/** 明细表单提交成功后，刷新已展开行的明细列表 */
function handleDetailSuccess(lineId: number) {
  detailListRefs.value[lineId]?.handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)

defineExpose({ handleRefresh })
</script>

<template>
  <div>
    <ElButton v-if="isUpdate" type="primary" plain @click="handleForm('create')" class="mb-10px">
      <Icon icon="ep:plus" class="mr-5px" /> 添加调拨物料
    </ElButton>
    <ElTable
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      border
      :row-key="(row: any) => row.id"
    >
      <ElTableColumn type="expand">
        <template #default="scope">
          <TransferDetailList
            :ref="(el: any) => setDetailListRef(scope.row.id, el)"
            :transfer-id="props.transferId"
            :line-id="scope.row.id"
            :item-id="scope.row.itemId"
            :line-quantity="scope.row.quantity"
            :form-type="props.formType"
            @edit-detail="
              (detailId: number) => handleDetailForm(scope.row.id, scope.row.itemId, detailId)
            "
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="物料编码" align="center" prop="itemCode" min-width="120" />
      <ElTableColumn label="物料名称" align="center" prop="itemName" min-width="140" />
      <ElTableColumn label="规格型号" align="center" prop="specification" min-width="120" />
      <ElTableColumn label="单位" align="center" prop="unitMeasureName" width="80" />
      <ElTableColumn label="转移数量" align="center" prop="quantity" width="100" />
      <ElTableColumn label="批次号" align="center" prop="batchCode" min-width="120" />
      <ElTableColumn label="移出仓库" align="center" prop="fromWarehouseName" min-width="120" />
      <ElTableColumn label="移出库区" align="center" prop="fromLocationName" min-width="120" />
      <ElTableColumn label="移出库位" align="center" prop="fromAreaName" min-width="120" />
      <ElTableColumn
        v-if="isUpdate || isStock"
        label="操作"
        align="center"
        width="180"
        fixed="right"
      >
        <template #default="scope">
          <ElButton v-if="isUpdate" link type="primary" @click="handleForm('update', scope.row.id)">
            编辑
          </ElButton>
          <ElButton v-if="isUpdate" link type="danger" @click="handleDelete(scope.row.id)">
            删除
          </ElButton>
          <ElButton v-if="isStock" link type="success" @click="handleStock(scope.row.id)">
            上架
          </ElButton>
          <PrinterLabel
            v-if="isStock"
            :bizId="scope.row.batchId"
            :bizCode="scope.row.batchCode"
            :bizType="BarcodeBizTypeEnum.BATCH"
          />
        </template>
      </ElTableColumn>
    </ElTable>
  </div>

  <!-- 添加/编辑行弹窗 -->
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="1080px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="选择库存" prop="materialStockId">
            <WmMaterialStockSelect
              v-model="formData.materialStockId"
              @change="handleStockChange"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8" v-if="formData.itemId">
          <ElFormItem label="物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="转移数量" prop="quantity">
            <ElInputNumber
              v-model="formData.quantity"
              :precision="2"
              :min="0"
              :max="quantityMax"
              controls-position="right"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="批次号">
            <ElInput v-model="formData.batchCode" placeholder="请输入批次号" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="移出仓库" prop="fromWarehouseId">
            <WmWarehouseSelect v-model="formData.fromWarehouseId" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="移出库区" prop="fromLocationId">
            <WmWarehouseLocationSelect
              v-model="formData.fromLocationId"
              :warehouse-id="formData.fromWarehouseId"
              disabled
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="移出库位" prop="fromAreaId">
            <WmWarehouseAreaSelect
              v-model="formData.fromAreaId"
              :location-id="formData.fromLocationId"
              disabled
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>

  <!-- 上架明细添加/编辑弹窗 -->
  <TransferDetailForm
    ref="detailFormRef"
    :transfer-id="props.transferId"
    @success="handleDetailSuccess"
  />
</template>
