<!-- 商品分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ProductCategoryRespVO, ProductCategorySaveReqVO } from '@/api/mall/product/category'

import {
  createCategory,
  getCategory,
  getCategoryList,
  updateCategory
} from '@/api/mall/product/category'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'ProductCategoryForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}商品分类`)
const formLoading = ref(false)
const formData = ref<Partial<ProductCategorySaveReqVO>>({
  id: undefined,
  parentId: 0,
  name: '',
  picUrl: '',
  sort: 0,
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive<FormRules<ProductCategorySaveReqVO>>({
  parentId: [{ required: true, message: '请选择上级分类', trigger: 'change' }],
  name: [{ required: true, message: '分类名称不能为空', trigger: 'blur' }],
  picUrl: [{ required: true, message: '分类图片不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '分类排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '开启状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const categoryList = ref<ProductCategoryRespVO[]>([]) // 一级分类，作为上级分类选项

/** 打开表单 */
async function open(id?: number, parentId?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getCategory(id)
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
  // 加载一级分类
  categoryList.value = await getCategoryList({ parentId: 0 })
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
    const data = formData.value as ProductCategorySaveReqVO
    if (!formData.value.id) {
      await createCategory(data)
    } else {
      await updateCategory(data)
    }
    message.success('操作成功')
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
    parentId: 0,
    name: '',
    picUrl: '',
    sort: 0,
    status: CommonStatusEnum.ENABLE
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
      label-width="120px"
      v-loading="formLoading"
    >
      <ElFormItem label="上级分类" prop="parentId">
        <ElSelect v-model="formData.parentId" placeholder="请选择上级分类">
          <ElOption :key="0" label="顶级分类" :value="0" />
          <ElOption
            v-for="item in buildStatusOptions(categoryList)"
            :key="item.id"
            :label="item.name"
            :value="item.id"
            :disabled="item.disabled"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="分类名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入分类名称" />
      </ElFormItem>
      <ElFormItem label="移动端分类图" prop="picUrl">
        <ImageUpload v-model="formData.picUrl" />
        <div style="font-size: 10px" class="pl-10px">推荐 180x180 图片分辨率</div>
      </ElFormItem>
      <ElFormItem label="分类排序" prop="sort">
        <ElInputNumber v-model="formData.sort" controls-position="right" :min="0" />
      </ElFormItem>
      <ElFormItem label="开启状态" prop="status">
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
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
