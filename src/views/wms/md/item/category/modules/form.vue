<!-- 商品分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { WmsItemCategorySaveReqVO } from '@/api/wms/md/item/category'

import {
  createItemCategory,
  getItemCategory,
  getSimpleItemCategoryList,
  updateItemCategory
} from '@/api/wms/md/item/category'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'
import { generateWmsCode } from '@/views/wms/utils'

defineOptions({ name: 'WmsItemCategoryForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}商品分类`)
const formLoading = ref(false)
const formData = ref<Partial<WmsItemCategorySaveReqVO>>({
  id: undefined,
  parentId: undefined,
  code: undefined,
  name: undefined,
  sort: 0,
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive<FormRules<WmsItemCategorySaveReqVO>>({
  parentId: [{ required: true, message: '上级分类不能为空', trigger: 'blur' }],
  code: [{ required: true, message: '分类编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '分类名称不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '显示排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const categoryTree = ref<Tree[]>([]) // 上级分类树

/** 打开表单 */
async function open(id?: number, parentId?: number) {
  dialogVisible.value = true
  resetForm(parentId)
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getItemCategory(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 加载上级分类树
  await getTree()
}

/** 加载上级分类树 */
async function getTree() {
  categoryTree.value = []
  const data = await getSimpleItemCategoryList()
  const category: Tree = { id: 0, name: '顶级分类', children: [] }
  category.children = handleTree(data, 'id', 'parentId')
  categoryTree.value.push(category)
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
    const data = formData.value as WmsItemCategorySaveReqVO
    if (formData.value.id) {
      await updateItemCategory(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createItemCategory(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm(parentId?: number) {
  formData.value = {
    id: undefined,
    parentId,
    code: undefined,
    name: undefined,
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
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="上级分类" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="categoryTree"
          :props="defaultProps"
          check-strictly
          default-expand-all
          placeholder="请选择上级分类"
        />
      </el-form-item>
      <el-form-item label="分类编号" prop="code">
        <el-input v-model="formData.code" maxlength="20" placeholder="请输入分类编号">
          <template #append>
            <el-button @click="formData.code = generateWmsCode('C')">生成</el-button>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="分类名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入分类名称" />
      </el-form-item>
      <el-form-item label="显示排序" prop="sort">
        <el-input-number
          v-model="formData.sort"
          :min="0"
          class="!w-1/1"
          controls-position="right"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="formData.status" clearable placeholder="请选择状态">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
