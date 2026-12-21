<!-- 销售出库拣货明细表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmMaterialStockRespVO } from '@/api/mes/wm/material-stock'
import type {
  MesWmProductSalesDetailRespVO,
  MesWmProductSalesDetailSaveReqVO
} from '@/api/mes/wm/product-sales/detail'

import {
  createProductSalesDetail,
  getProductSalesDetail,
  updateProductSalesDetail
} from '@/api/mes/wm/product-sales/detail'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { WmBatchSelect } from '@/views/mes/wm/batch/components'
import { WmMaterialStockSelect } from '@/views/mes/wm/material-stock/components'
import {
  WmWarehouseAreaSelect,
  WmWarehouseLocationSelect,
  WmWarehouseSelect
} from '@/views/mes/wm/warehouse/components'

defineOptions({ name: 'ProductSalesDetailForm' })
const emit = defineEmits<{ success: [lineId: number] }>()

const props = defineProps<{
  salesId: number
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const currentLineId = ref<number>()
const defaultData: Partial<MesWmProductSalesDetailRespVO> = {
  id: undefined,
  lineId: undefined,
  salesId: undefined,
  itemId: undefined,
  quantity: undefined,
  materialStockId: undefined,
  warehouseId: undefined,
  locationId: undefined,
  areaId: undefined,
  batchId: undefined,
  batchCode: undefined
}
const formData = ref<Partial<MesWmProductSalesDetailRespVO>>({ ...defaultData })
const quantityMax = ref<number | undefined>(undefined) // 数量上限（在库数量）
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  materialStockId: [{ required: true, message: '请选择库存记录', trigger: 'change' }],
  quantity: [{ required: true, message: '数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(lineId: number, itemId?: number, detailId?: number) {
  dialogVisible.value = true
  dialogTitle.value = detailId ? '编辑拣货明细' : '添加拣货明细'
  currentLineId.value = lineId
  resetForm()
  // 修改时，设置数据
  if (detailId) {
    formData.value.id = detailId
    formLoading.value = true
    try {
      const data = await getProductSalesDetail(detailId)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  } else if (itemId) {
    formData.value.itemId = itemId
  }
}

/** 批次选中回调，同步 batchCode */
function handleBatchChange(batch: any) {
  formData.value.batchCode = batch?.code
}

/** 库存选中回调 —— 自动回填仓库/库区/库位/批次/数量 */
function handleStockChange(stock: MesWmMaterialStockRespVO | undefined) {
  if (!stock) {
    formData.value.warehouseId = undefined
    formData.value.locationId = undefined
    formData.value.areaId = undefined
    formData.value.batchId = undefined
    formData.value.batchCode = undefined
    formData.value.quantity = undefined
    quantityMax.value = undefined
    return
  }
  formData.value.warehouseId = stock.warehouseId
  formData.value.locationId = stock.locationId
  formData.value.areaId = stock.areaId
  formData.value.batchId = stock.batchId
  formData.value.batchCode = stock.batchCode
  formData.value.quantity = stock.quantity
  quantityMax.value = stock.quantity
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
      salesId: props.salesId,
      lineId: currentLineId.value
    } as MesWmProductSalesDetailSaveReqVO
    if (!formData.value.id) {
      await createProductSalesDetail(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProductSalesDetail(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success', currentLineId.value!)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  quantityMax.value = undefined
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="选择库存" prop="materialStockId">
            <WmMaterialStockSelect
              v-model="formData.materialStockId"
              :item-id="formData.itemId"
              :batch-id="formData.batchId"
              @change="handleStockChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="数量" prop="quantity">
            <ElInputNumber
              v-model="formData.quantity"
              :precision="2"
              :min="0"
              :max="quantityMax"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="出库仓库" prop="warehouseId">
            <WmWarehouseSelect v-model="formData.warehouseId" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="库区" prop="locationId">
            <WmWarehouseLocationSelect
              v-model="formData.locationId"
              :warehouse-id="formData.warehouseId"
              disabled
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="库位" prop="areaId">
            <WmWarehouseAreaSelect
              v-model="formData.areaId"
              :location-id="formData.locationId"
              disabled
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="批次号" prop="batchId">
            <WmBatchSelect
              v-model="formData.batchId"
              :item-id="formData.itemId"
              @change="handleBatchChange"
              disabled
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
