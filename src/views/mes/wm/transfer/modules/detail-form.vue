<!-- 转移单上架明细表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmTransferDetailRespVO,
  MesWmTransferDetailSaveReqVO
} from '@/api/mes/wm/transfer/detail'

import {
  createTransferDetail,
  getTransferDetail,
  updateTransferDetail
} from '@/api/mes/wm/transfer/detail'
import { MdItemSelect } from '@/views/mes/md/item/components'
import {
  WmWarehouseAreaSelect,
  WmWarehouseLocationSelect,
  WmWarehouseSelect
} from '@/views/mes/wm/warehouse/components'

defineOptions({ name: 'TransferDetailForm' })
const emit = defineEmits<{ success: [lineId: number] }>()

const props = defineProps<{
  transferId: number
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const currentLineId = ref<number>()
const defaultData: Partial<MesWmTransferDetailRespVO> = {
  id: undefined,
  lineId: undefined,
  transferId: undefined,
  itemId: undefined,
  quantity: undefined,
  batchId: undefined,
  toWarehouseId: undefined,
  toLocationId: undefined,
  toAreaId: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmTransferDetailRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  toWarehouseId: [{ required: true, message: '移入仓库不能为空', trigger: 'change' }],
  toLocationId: [{ required: true, message: '移入库区不能为空', trigger: 'change' }],
  toAreaId: [{ required: true, message: '移入库位不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(lineId: number, itemId?: number, detailId?: number) {
  dialogVisible.value = true
  dialogTitle.value = detailId ? '编辑调拨明细' : '添加调拨明细'
  currentLineId.value = lineId
  resetForm()
  // 修改时，设置数据
  if (detailId) {
    formData.value.id = detailId
    formLoading.value = true
    try {
      const data = await getTransferDetail(detailId)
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
      transferId: props.transferId,
      lineId: currentLineId.value
    } as MesWmTransferDetailSaveReqVO
    if (!formData.value.id) {
      await createTransferDetail(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateTransferDetail(data)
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
      <el-form-item label="移入仓库" prop="toWarehouseId">
        <WmWarehouseSelect v-model="formData.toWarehouseId" />
      </el-form-item>
      <el-form-item label="移入库区" prop="toLocationId" v-if="formData.toWarehouseId">
        <WmWarehouseLocationSelect
          v-model="formData.toLocationId"
          :warehouse-id="formData.toWarehouseId"
        />
      </el-form-item>
      <el-form-item label="移入库位" prop="toAreaId" v-if="formData.toLocationId">
        <WmWarehouseAreaSelect v-model="formData.toAreaId" :location-id="formData.toLocationId" />
      </el-form-item>
      <el-form-item label="数量" prop="quantity">
        <el-input-number
          v-model="formData.quantity"
          :precision="2"
          :min="0"
          controls-position="right"
          class="!w-full"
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
