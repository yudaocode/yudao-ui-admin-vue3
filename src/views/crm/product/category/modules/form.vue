<!-- 产品分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  CrmProductCategoryCreateReqVO,
  CrmProductCategoryRespVO
} from '@/api/crm/product/category'

import {
  createProductCategory,
  getProductCategory,
  getProductCategoryList,
  updateProductCategory
} from '@/api/crm/product/category'

defineOptions({ name: 'CrmProductCategoryForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}产品分类`)
const formLoading = ref(false)
const defaultData: Partial<CrmProductCategoryCreateReqVO> = {
  id: undefined,
  name: undefined,
  parentId: undefined
}
const formData = ref<Partial<CrmProductCategoryCreateReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<CrmProductCategoryCreateReqVO>>({
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }],
  parentId: [{ required: true, message: '父级分类不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const productCategoryList = ref<CrmProductCategoryRespVO[]>([]) // 一级产品分类，作为上级分类选项

/** 打开表单 */
async function open(id?: number, parentId?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getProductCategory(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  } else if (parentId !== undefined) {
    // 新增下级时，预设上级分类
    formData.value.parentId = parentId
  }
  // 加载上级分类选项
  productCategoryList.value = await getProductCategoryList({ parentId: 0 })
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as CrmProductCategoryCreateReqVO
    if (!formData.value.id) {
      await createProductCategory(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProductCategory(data)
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="父级分类" prop="parentId">
        <el-select v-model="formData.parentId" placeholder="请选择上级分类">
          <el-option :key="0" label="顶级分类" :value="0" />
          <el-option
            v-for="item in productCategoryList"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名称" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
