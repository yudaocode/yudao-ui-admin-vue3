<!-- 外协收货明细表单弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmOutsourceReceiptDetailRespVO,
  MesWmOutsourceReceiptDetailSaveReqVO
} from '@/api/mes/wm/outsource-receipt/detail'

import {
  createOutsourceReceiptDetail,
  getOutsourceReceiptDetail,
  updateOutsourceReceiptDetail
} from '@/api/mes/wm/outsource-receipt/detail'
import { MdItemSelect } from '@/views/mes/md/item/components'
import {
  WmWarehouseAreaSelect,
  WmWarehouseLocationSelect,
  WmWarehouseSelect
} from '@/views/mes/wm/warehouse/components'

defineOptions({ name: 'OutsourceReceiptDetailForm' })

const props = defineProps<{
  receiptId: number
}>()

const emit = defineEmits<{ success: [lineId?: number] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const currentLineId = ref<number>()
const formRef = ref<FormInstance>()
// batchCode 为既有表单项，后端明细 VO 无此字段
const defaultData: Partial<MesWmOutsourceReceiptDetailRespVO> & { batchCode?: string } = {
  id: undefined,
  lineId: undefined,
  receiptId: undefined,
  itemId: undefined,
  batchCode: undefined,
  quantity: undefined,
  warehouseId: undefined,
  locationId: undefined,
  areaId: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmOutsourceReceiptDetailRespVO> & { batchCode?: string }>({
  ...defaultData
})
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  batchCode: [{ required: true, message: '批次号不能为空', trigger: 'blur' }],
  warehouseId: [{ required: true, message: '入库仓库不能为空', trigger: 'change' }],
  locationId: [{ required: true, message: '库区不能为空', trigger: 'change' }],
  areaId: [{ required: true, message: '库位不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '数量不能为空', trigger: 'blur' }]
})

/** 打开弹窗 */
async function open(lineId: number, itemId?: number, detailId?: number) {
  dialogVisible.value = true
  dialogTitle.value = detailId ? '编辑收货明细' : '添加收货明细'
  currentLineId.value = lineId
  resetForm()
  if (detailId) {
    formData.value.id = detailId
    formLoading.value = true
    try {
      const data = await getOutsourceReceiptDetail(detailId)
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
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      receiptId: props.receiptId,
      lineId: currentLineId.value
    } as MesWmOutsourceReceiptDetailSaveReqVO
    if (!formData.value.id) {
      await createOutsourceReceiptDetail(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateOutsourceReceiptDetail(data)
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
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="600px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-form-item label="物料" prop="itemId">
        <MdItemSelect v-model="formData.itemId" disabled />
      </el-form-item>
      <el-form-item label="批次号" prop="batchCode">
        <el-input v-model="formData.batchCode" placeholder="请输入批次号" />
      </el-form-item>
      <el-form-item label="入库仓库" prop="warehouseId">
        <WmWarehouseSelect v-model="formData.warehouseId" />
      </el-form-item>
      <el-form-item label="库区" prop="locationId" v-if="formData.warehouseId">
        <WmWarehouseLocationSelect
          v-model="formData.locationId"
          :warehouse-id="formData.warehouseId"
        />
      </el-form-item>
      <el-form-item label="库位" prop="areaId" v-if="formData.locationId">
        <WmWarehouseAreaSelect v-model="formData.areaId" :location-id="formData.locationId" />
      </el-form-item>
      <el-form-item label="数量" prop="quantity">
        <el-input-number
          v-model="formData.quantity"
          :precision="2"
          :min="0"
          controls-position="right"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
