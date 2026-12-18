<!-- 商品属性值新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ProductPropertyValueSaveReqVO } from '@/api/mall/product/property'

import {
  createPropertyValue,
  getPropertyValue,
  updatePropertyValue
} from '@/api/mall/product/property'

defineOptions({ name: 'ProductPropertyValueForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}商品属性值`)
const formLoading = ref(false)
const formData = ref<Partial<ProductPropertyValueSaveReqVO>>({
  id: undefined,
  propertyId: undefined,
  name: '',
  remark: undefined
})
const formRules = reactive<FormRules<ProductPropertyValueSaveReqVO>>({
  propertyId: [{ required: true, message: '属性不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(propertyId: number, id?: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.propertyId = propertyId
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getPropertyValue(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef) {
    return
  }
  const valid = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ProductPropertyValueSaveReqVO
    if (!formData.value.id) {
      await createPropertyValue(data)
      message.success(t('common.createSuccess'))
    } else {
      await updatePropertyValue(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    propertyId: undefined,
    name: '',
    remark: undefined
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="属性编号" prop="propertyId">
        <el-input v-model="formData.propertyId" disabled />
      </el-form-item>
      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名称" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" placeholder="请输入内容" type="textarea" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
