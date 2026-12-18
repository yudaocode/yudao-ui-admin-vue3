<!-- 辅助核算类别新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  FmsAuxiliaryTypeRespVO,
  FmsAuxiliaryTypeSaveReqVO
} from '@/api/fms/config/auxiliary/type'

import { createAuxiliaryType, updateAuxiliaryType } from '@/api/fms/config/auxiliary/type'
import { useFmsStore } from '@/views/fms/store/fms'

defineOptions({ name: 'FmsAuxiliaryTypeForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()
const fmsStore = useFmsStore()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}类别`)
const formLoading = ref(false)
const formData = ref<FmsAuxiliaryTypeSaveReqVO>({
  id: undefined,
  accountSetId: 0,
  name: ''
})
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(row?: FmsAuxiliaryTypeRespVO) {
  const accountSetId = fmsStore.getAccountSetId
  if (!accountSetId) {
    return
  }
  dialogVisible.value = true
  resetForm(accountSetId)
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
    if (!formData.value.id) {
      await createAuxiliaryType(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateAuxiliaryType(formData.value)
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
function resetForm(accountSetId: number) {
  formData.value = {
    id: undefined,
    accountSetId,
    name: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="420px">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="80px">
      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" maxlength="255" placeholder="请输入分类名称" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
