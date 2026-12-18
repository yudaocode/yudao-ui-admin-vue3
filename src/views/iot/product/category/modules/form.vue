<!-- 产品分类新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { IotProductCategorySaveReqVO } from '@/api/iot/product/category'

import {
  createProductCategory,
  getProductCategory,
  updateProductCategory
} from '@/api/iot/product/category'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'ProductCategoryForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}产品分类`)
const formLoading = ref(false)
const defaultData: Partial<IotProductCategorySaveReqVO> = {
  id: undefined,
  name: undefined,
  sort: 0,
  status: CommonStatusEnum.ENABLE,
  description: undefined
}
const formData = ref<Partial<IotProductCategorySaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<IotProductCategorySaveReqVO>>({
  name: [{ required: true, message: '分类名字不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '分类状态不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '分类排序不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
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
    const data = formData.value as IotProductCategorySaveReqVO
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
      <el-form-item label="分类名字" prop="name">
        <el-input v-model="formData.name" placeholder="请输入分类名字" />
      </el-form-item>
      <el-form-item label="分类排序" prop="sort">
        <el-input v-model="formData.sort" placeholder="请输入分类排序" />
      </el-form-item>
      <el-form-item label="分类状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="分类描述" prop="description">
        <el-input type="textarea" v-model="formData.description" placeholder="请输入分类描述" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
