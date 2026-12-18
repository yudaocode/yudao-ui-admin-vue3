<!-- 示例分类新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { Demo02CategorySaveReqVO } from '@/api/infra/demo/demo02'

import {
  createDemo02Category,
  getDemo02Category,
  getDemo02CategoryList,
  updateDemo02Category
} from '@/api/infra/demo/demo02'
import { defaultProps, handleTree } from '@/utils/tree'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}示例分类`)
const formLoading = ref(false)
const defaultData: Partial<Demo02CategorySaveReqVO> = {
  name: undefined,
  parentId: undefined
}
const formData = ref<Partial<Demo02CategorySaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<Demo02CategorySaveReqVO>>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  parentId: [{ required: true, message: '父级编号不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const demo02CategoryTree = ref<Tree[]>([]) // 上级选项，含虚拟的顶级节点

/** 打开表单 */
async function open(id?: number, parentId?: number) {
  resetForm()
  dialogVisible.value = true
  formLoading.value = true
  try {
    if (id) {
      formData.value.id = id
      formData.value = await getDemo02Category(id)
    } else if (parentId !== undefined) {
      // 新增下级时，预设父级
      formData.value.parentId = parentId
    }
    await loadDemo02CategoryTree()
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
    const data = formData.value as Demo02CategorySaveReqVO
    if (data.id) {
      await updateDemo02Category(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createDemo02Category(data)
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
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.clearValidate()
}

/** 加载示例分类树 */
async function loadDemo02CategoryTree() {
  const data = await getDemo02CategoryList()
  const root: Tree = { id: 0, name: '顶级示例分类', children: [] }
  root.children = handleTree(data, 'id', 'parentId')
  demo02CategoryTree.value = [root]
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
      <el-form-item label="名字" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名字" />
      </el-form-item>
      <el-form-item label="父级编号" prop="parentId">
        <el-tree-select
          v-model="formData.parentId"
          :data="demo02CategoryTree"
          :props="defaultProps"
          check-strictly
          default-expand-all
          placeholder="请选择父级编号"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
