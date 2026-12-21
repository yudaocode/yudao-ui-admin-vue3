<!-- 外协发料单明细表单弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmOutsourceIssueDetailRespVO,
  MesWmOutsourceIssueDetailSaveReqVO
} from '@/api/mes/wm/outsource-issue/detail'
import type { MesWmMaterialStockRespVO } from '@/api/mes/wm/material-stock'

import {
  createOutsourceIssueDetail,
  getOutsourceIssueDetail,
  updateOutsourceIssueDetail
} from '@/api/mes/wm/outsource-issue/detail'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { WmMaterialStockSelect } from '@/views/mes/wm/material-stock/components'
import {
  WmWarehouseAreaSelect,
  WmWarehouseLocationSelect,
  WmWarehouseSelect
} from '@/views/mes/wm/warehouse/components'

defineOptions({ name: 'OutsourceIssueDetailForm' })

const props = defineProps<{
  issueId: number
}>()

const emit = defineEmits<{ success: [lineId?: number] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const currentLineId = ref<number>()
const quantityMax = ref<number | undefined>(undefined) // 数量上限（在库数量）
const formRef = ref<FormInstance>()
const defaultData: Partial<MesWmOutsourceIssueDetailRespVO> = {
  id: undefined,
  lineId: undefined,
  issueId: undefined,
  itemId: undefined,
  materialStockId: undefined,
  quantity: undefined,
  batchId: undefined,
  batchCode: undefined,
  warehouseId: undefined,
  locationId: undefined,
  areaId: undefined
}
const formData = ref<Partial<MesWmOutsourceIssueDetailRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  materialStockId: [{ required: true, message: '请选择库存记录', trigger: 'change' }],
  quantity: [{ required: true, message: '数量不能为空', trigger: 'blur' }]
})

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

/** 打开弹窗 */
async function open(lineId: number, itemId?: number, detailId?: number) {
  dialogVisible.value = true
  dialogTitle.value = detailId ? '编辑发料明细' : '添加发料明细'
  currentLineId.value = lineId
  resetForm()
  // 修改时，设置数据
  if (detailId) {
    formData.value.id = detailId
    formLoading.value = true
    try {
      const data = await getOutsourceIssueDetail(detailId)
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
      issueId: props.issueId,
      lineId: currentLineId.value
    } as MesWmOutsourceIssueDetailSaveReqVO
    if (!formData.value.id) {
      await createOutsourceIssueDetail(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateOutsourceIssueDetail(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success', currentLineId.value)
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
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-row>
        <el-col :span="8">
          <el-form-item label="库存记录" prop="materialStockId">
            <WmMaterialStockSelect
              v-model="formData.materialStockId"
              :item-id="formData.itemId"
              @change="handleStockChange"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="数量" prop="quantity">
            <el-input-number
              v-model="formData.quantity"
              :precision="2"
              :min="0"
              :max="quantityMax"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="发料仓库" prop="warehouseId">
            <WmWarehouseSelect v-model="formData.warehouseId" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="库区" prop="locationId">
            <WmWarehouseLocationSelect
              v-model="formData.locationId"
              :warehouse-id="formData.warehouseId"
              disabled
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="库位" prop="areaId">
            <WmWarehouseAreaSelect
              v-model="formData.areaId"
              :location-id="formData.locationId"
              disabled
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="批次号">
            <el-input :model-value="formData.batchCode" disabled />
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
