<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  FmsAuxiliaryItemRespVO,
  FmsAuxiliaryItemSaveReqVO
} from '@/api/fms/config/auxiliary/item'
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'

import { createAuxiliaryItem, updateAuxiliaryItem } from '@/api/fms/config/auxiliary/item'
import { FMS_AUXILIARY_TYPE } from '@/utils/constants'
import { useFmsStore } from '@/views/fms/store/fms'

defineOptions({ name: 'FmsAuxiliaryItemForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()
const fmsStore = useFmsStore()

const dialogVisible = ref(false)
const currentAuxiliaryType = ref<FmsAuxiliaryTypeRespVO>()
const title = computed(() =>
  formData.value.id ? '编辑辅助核算' : `新增${currentAuxiliaryType.value?.name || '辅助核算'}`
)
const formLoading = ref(false)
const formData = ref<FmsAuxiliaryItemSaveReqVO>({
  id: undefined,
  accountSetId: 0,
  auxiliaryTypeId: 0,
  code: '',
  name: ''
})
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

const isInventory = computed(
  () => currentAuxiliaryType.value?.type === FMS_AUXILIARY_TYPE.INVENTORY
)

/** 打开表单 */
function open(auxiliaryType: FmsAuxiliaryTypeRespVO, row?: FmsAuxiliaryItemRespVO) {
  const accountSetId = fmsStore.getAccountSetId
  if (!accountSetId) {
    return
  }
  dialogVisible.value = true
  currentAuxiliaryType.value = auxiliaryType
  resetForm(accountSetId, auxiliaryType.id)
  // 修改时，设置数据
  if (row) {
    formData.value = { ...row }
  }
  nextTick(() => formRef.value?.clearValidate())
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!isInventory.value) {
      formData.value.specification = undefined
      formData.value.unit = undefined
    }
    if (!formData.value.id) {
      await createAuxiliaryItem(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateAuxiliaryItem(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm(accountSetId: number, auxiliaryTypeId: number) {
  formData.value = {
    id: undefined,
    accountSetId,
    auxiliaryTypeId,
    code: '',
    name: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="520px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="88px"
    >
      <el-form-item label="编码" prop="code">
        <el-input v-model="formData.code" maxlength="64" placeholder="请输入编码" />
      </el-form-item>
      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" maxlength="255" placeholder="请输入名称" />
      </el-form-item>
      <template v-if="isInventory">
        <el-form-item label="规格" prop="specification">
          <el-input v-model="formData.specification" maxlength="255" placeholder="请输入规格" />
        </el-form-item>
        <el-form-item label="单位" prop="unit">
          <el-input v-model="formData.unit" maxlength="255" placeholder="请输入单位" />
        </el-form-item>
      </template>
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="formData.remark"
          maxlength="500"
          placeholder="请输入备注"
          show-word-limit
          type="textarea"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
