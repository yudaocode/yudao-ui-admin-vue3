<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  FmsAuxiliaryItemRespVO,
  FmsAuxiliaryItemSaveReqVO
} from '@/api/fms/config/auxiliary/item'
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'

import {
  createAuxiliaryItem,
  getAuxiliaryItem,
  updateAuxiliaryItem
} from '@/api/fms/config/auxiliary/item'
import { FMS_AUXILIARY_TYPE } from '@/utils/constants'
import { useFmsStore } from '@/views/fms/store/fms'

defineOptions({ name: 'FmsAuxiliaryItemForm' })
const emit = defineEmits<{ success: [] }>()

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
async function open(auxiliaryType: FmsAuxiliaryTypeRespVO, row?: FmsAuxiliaryItemRespVO) {
  const accountSetId = fmsStore.getAccountSetId
  if (!accountSetId) {
    return
  }
  dialogVisible.value = true
  currentAuxiliaryType.value = auxiliaryType
  resetForm(accountSetId, auxiliaryType.id)
  // 修改时，设置数据
  if (row) {
    formData.value.id = row.id
    formLoading.value = true
    try {
      const data = await getAuxiliaryItem(accountSetId, row.id)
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
  }
  nextTick(() => formRef.value?.clearValidate())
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
    if (!isInventory.value) {
      formData.value.specification = undefined
      formData.value.unit = undefined
    }
    if (!formData.value.id) {
      await createAuxiliaryItem(formData.value)
    } else {
      await updateAuxiliaryItem(formData.value)
    }
    message.success('操作成功')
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
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="88px"
    >
      <ElFormItem label="编码" prop="code">
        <ElInput v-model="formData.code" maxlength="64" placeholder="请输入编码" />
      </ElFormItem>
      <ElFormItem label="名称" prop="name">
        <ElInput v-model="formData.name" maxlength="255" placeholder="请输入名称" />
      </ElFormItem>
      <template v-if="isInventory">
        <ElFormItem label="规格" prop="specification">
          <ElInput v-model="formData.specification" maxlength="255" placeholder="请输入规格" />
        </ElFormItem>
        <ElFormItem label="单位" prop="unit">
          <ElInput v-model="formData.unit" maxlength="255" placeholder="请输入单位" />
        </ElFormItem>
      </template>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          maxlength="500"
          placeholder="请输入备注"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
