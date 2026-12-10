<!-- 商品品牌新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ProductBrandUpdateReqVO } from '@/api/mall/product/brand'

import { createBrand, getBrand, updateBrand } from '@/api/mall/product/brand'
import { CommonStatusEnum } from '@/utils/constants'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'ProductBrandForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'}品牌`)
const formLoading = ref(false)
const formData = ref<Partial<ProductBrandUpdateReqVO>>({
  id: undefined,
  name: '',
  picUrl: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  description: ''
})
const formRules = reactive<FormRules<ProductBrandUpdateReqVO>>({
  name: [{ required: true, message: '品牌名称不能为空', trigger: 'blur' }],
  picUrl: [{ required: true, message: '品牌图片不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '品牌排序不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  formType.value = id ? 'update' : 'create'
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getBrand(id)
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef) return
  const valid = await formRef.value!.validate()
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ProductBrandUpdateReqVO
    if (formType.value === 'create') {
      await createBrand(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateBrand(data)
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

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="80px"
      v-loading="formLoading"
    >
      <el-form-item label="品牌名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入品牌名称" />
      </el-form-item>
      <el-form-item label="品牌图片" prop="picUrl">
        <UploadImg v-model="formData.picUrl" :limit="1" :is-show-tip="false" />
      </el-form-item>
      <el-form-item label="品牌排序" prop="sort">
        <el-input-number v-model="formData.sort" controls-position="right" :min="0" />
      </el-form-item>
      <el-form-item label="品牌状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="品牌描述">
        <el-input v-model="formData.description" type="textarea" placeholder="请输入品牌描述" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
