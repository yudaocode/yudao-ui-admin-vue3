<!-- 商品品牌新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ProductBrandSaveReqVO } from '@/api/mall/product/brand'

import { createBrand, getBrand, updateBrand } from '@/api/mall/product/brand'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'ProductBrandForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}品牌`)
const formLoading = ref(false)
const formData = ref<Partial<ProductBrandSaveReqVO>>({
  id: undefined,
  name: '',
  picUrl: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  description: ''
})
const formRules = reactive<FormRules<ProductBrandSaveReqVO>>({
  name: [{ required: true, message: '品牌名称不能为空', trigger: 'blur' }],
  picUrl: [{ required: true, message: '品牌图片不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '品牌排序不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getBrand(id)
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
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ProductBrandSaveReqVO
    if (!formData.value.id) {
      await createBrand(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateBrand(data)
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
    name: '',
    picUrl: '',
    sort: 0,
    status: CommonStatusEnum.ENABLE,
    description: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="80px"
      v-loading="formLoading"
    >
      <ElFormItem label="品牌名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入品牌名称" />
      </ElFormItem>
      <ElFormItem label="品牌图片" prop="picUrl">
        <ImageUpload v-model="formData.picUrl" />
      </ElFormItem>
      <ElFormItem label="品牌排序" prop="sort">
        <ElInputNumber v-model="formData.sort" controls-position="right" :min="0" />
      </ElFormItem>
      <ElFormItem label="品牌状态" prop="status">
        <ElRadioGroup v-model="formData.status">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="品牌描述">
        <ElInput v-model="formData.description" type="textarea" placeholder="请输入品牌描述" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
