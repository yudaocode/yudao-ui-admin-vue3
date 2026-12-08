<template>
  <div>
    <el-button v-if="isUpdate" type="primary" plain @click="openForm('create')" class="mb-10px">
      <Icon icon="ep:plus" class="mr-5px" /> 添加调拨物料
    </el-button>
    <el-table
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      border
      :row-key="(row: any) => row.id"
    >
      <el-table-column type="expand">
        <template #default="scope">
          <TransferDetailList
            :ref="(el: any) => setDetailListRef(scope.row.id, el)"
            :transfer-id="props.transferId"
            :line-id="scope.row.id"
            :item-id="scope.row.itemId"
            :line-quantity="scope.row.quantity"
            :form-type="props.formType"
            @edit-detail="
              (detailId: number) =>
                openDetailForm('update', scope.row.id, scope.row.itemId, detailId)
            "
          />
        </template>
      </el-table-column>
      <el-table-column label="物料编码" align="center" prop="itemCode" min-width="120" />
      <el-table-column label="物料名称" align="center" prop="itemName" min-width="140" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="转移数量" align="center" prop="quantity" width="100" />
      <el-table-column label="批次号" align="center" prop="batchCode" min-width="120" />
      <el-table-column label="移出仓库" align="center" prop="fromWarehouseName" min-width="120" />
      <el-table-column label="移出库区" align="center" prop="fromLocationName" min-width="120" />
      <el-table-column label="移出库位" align="center" prop="fromAreaName" min-width="120" />
      <el-table-column
        v-if="isUpdate || isStock"
        label="操作"
        align="center"
        width="180"
        fixed="right"
      >
        <template #default="scope">
          <el-button v-if="isUpdate" link type="primary" @click="openForm('update', scope.row.id)">
            编辑
          </el-button>
          <el-button v-if="isUpdate" link type="danger" @click="handleDelete(scope.row.id)">
            删除
          </el-button>
          <el-button v-if="isStock" link type="success" @click="handleStock(scope.row.id)">
            上架
          </el-button>
          <PrinterLabel
            v-if="isStock"
            :bizId="scope.row.batchId"
            :bizCode="scope.row.batchCode"
            :bizType="BarcodeBizTypeEnum.BATCH"
          />
        </template>
      </el-table-column>
    </el-table>
  </div>

  <Dialog :title="dialogTitle" v-model="dialogVisible" width="1080px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-row>
        <el-col :span="8">
          <el-form-item label="选择库存" prop="materialStockId">
            <WmMaterialStockSelect
              v-model="formData.materialStockId"
              @change="handleStockChange"
              class="!w-full"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8" v-if="formData.itemId">
          <el-form-item label="物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="转移数量" prop="quantity">
            <el-input-number
              v-model="formData.quantity"
              :precision="2"
              :min="0"
              :max="quantityMax"
              controls-position="right"
              class="!w-full"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="批次号">
            <el-input v-model="formData.batchCode" placeholder="请输入批次号" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="移出仓库" prop="fromWarehouseId">
            <WmWarehouseSelect v-model="formData.fromWarehouseId" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="移出库区" prop="fromLocationId">
            <WmWarehouseLocationSelect
              v-model="formData.fromLocationId"
              :warehouse-id="formData.fromWarehouseId"
              disabled
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="移出库位" prop="fromAreaId">
            <WmWarehouseAreaSelect
              v-model="formData.fromAreaId"
              :location-id="formData.fromLocationId"
              disabled
            />
          </el-form-item>
        </el-col>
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

  <TransferDetailForm
    ref="detailFormRef"
    :transfer-id="props.transferId"
    @success="onDetailFormSuccess"
  />
</template>

<script setup lang="ts">
import * as WmTransferLineApi from '@/api/mes/wm/transfer/line'
import MdItemSelect from '@/views/mes/md/item/components/MdItemSelect.vue'
import WmWarehouseSelect from '@/views/mes/wm/warehouse/components/WmWarehouseSelect.vue'
import WmWarehouseLocationSelect from '@/views/mes/wm/warehouse/components/WmWarehouseLocationSelect.vue'
import WmWarehouseAreaSelect from '@/views/mes/wm/warehouse/components/WmWarehouseAreaSelect.vue'
import WmMaterialStockSelect from '@/views/mes/wm/materialstock/components/WmMaterialStockSelect.vue'
import * as WmMaterialStockApi from '@/api/mes/wm/materialstock'
import TransferDetailList from './detail-list.vue'
import TransferDetailForm from './detail-form.vue'
import { PrinterLabel } from '@/views/mes/wm/barcode/components'
import { BarcodeBizTypeEnum } from '@/views/mes/utils/constants'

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
const list = ref<WmTransferLineApi.MesWmTransferLineRespVO[]>([])

/** 查询行列表 */
const getList = async () => {
  loading.value = true
  try {
    list.value = await WmTransferLineApi.getTransferLineList(props.transferId)
  } finally {
    loading.value = false
  }
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await WmTransferLineApi.deleteTransferLine(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

// ==================== 添加/编辑表单 ====================
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const lineFormType = ref('')
const formData = ref<Partial<WmTransferLineApi.MesWmTransferLineRespVO>>({
  id: undefined as number | undefined,
  transferId: undefined as number | undefined,
  materialStockId: undefined as number | undefined,
  itemId: undefined as number | undefined,
  itemCode: undefined,
  itemName: undefined,
  specification: undefined,
  unitMeasureName: undefined,
  quantity: undefined as number | undefined,
  batchId: undefined as number | undefined,
  batchCode: undefined as string | undefined,
  fromWarehouseId: undefined as number | undefined,
  fromWarehouseName: undefined,
  fromLocationId: undefined as number | undefined,
  fromLocationName: undefined,
  fromAreaId: undefined as number | undefined,
  fromAreaName: undefined,
  remark: undefined as string | undefined
})
const formRules = reactive({
  materialStockId: [{ required: true, message: '请选择库存', trigger: 'change' }],
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '转移数量不能为空', trigger: 'blur' }],
  fromWarehouseId: [{ required: true, message: '移出仓库不能为空', trigger: 'change' }],
  fromLocationId: [{ required: true, message: '移出库区不能为空', trigger: 'change' }],
  fromAreaId: [{ required: true, message: '移出库位不能为空', trigger: 'change' }]
})
const formRef = ref()
const quantityMax = ref<number | undefined>(undefined)

/** 库存选中回来，自动回填属性 */
const handleStockChange = (stock: WmMaterialStockApi.MesWmMaterialStockRespVO | undefined) => {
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

/** 打开表单弹窗 */
const openForm = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '添加调拨物料' : '编辑调拨物料'
  lineFormType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      formData.value = await WmTransferLineApi.getTransferLine(id)
      // 编辑时：如果行关联了库存台账，查询当前在库量作为数量上限
      if (formData.value.materialStockId) {
        try {
          const stock = await WmMaterialStockApi.getMaterialStock(formData.value.materialStockId)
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
const submitForm = async () => {
  await formRef.value.validate()
  formLoading.value = true
  try {
    const data = { ...formData.value, transferId: props.transferId } as unknown as WmTransferLineApi.MesWmTransferLineSaveReqVO
    if (lineFormType.value === 'create') {
      await WmTransferLineApi.createTransferLine(data)
      message.success(t('common.createSuccess'))
    } else {
      await WmTransferLineApi.updateTransferLine(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    await getList()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = {
    id: undefined as number | undefined,
    transferId: undefined,
    materialStockId: undefined,
    itemId: undefined as number | undefined,
    itemCode: undefined,
    itemName: undefined,
    specification: undefined,
    unitMeasureName: undefined,
    quantity: undefined,
    batchId: undefined,
    batchCode: undefined as string | undefined,
    fromWarehouseId: undefined,
    fromWarehouseName: undefined,
    fromLocationId: undefined,
    fromLocationName: undefined,
    fromAreaId: undefined,
    fromAreaName: undefined,
    remark: undefined as string | undefined
  }
  quantityMax.value = undefined
  formRef.value?.resetFields()
}

// ==================== 展开行：上架明细 ====================
const detailListRefs = ref<Record<number, InstanceType<typeof TransferDetailList>>>({})

/** 缓存子组件 ref */
const setDetailListRef = (lineId: number, el: any) => {
  if (el) {
    detailListRefs.value[lineId] = el
  }
}

// ==================== 上架明细表单（LineList 层级持有） ====================
const detailFormRef = ref()

/** 上架：直接打开明细创建表单 */
const handleStock = (lineId: number) => {
  const row = list.value.find((r) => r.id === lineId)
  openDetailForm('create', lineId, row?.itemId)
}

/** 打开上架明细表单 */
const openDetailForm = (type: string, lineId: number, itemId?: number, detailId?: number) => {
  detailFormRef.value.open(type, lineId, itemId, detailId)
}

/** 明细表单提交成功后，刷新已展开行的 DetailList */
const onDetailFormSuccess = (lineId: number) => {
  detailListRefs.value[lineId]?.getList()
}

// ==================== 初始化 ====================
defineExpose({ getList })

onMounted(async () => {
  await getList()
})
</script>
