<!-- 文件夹新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsKnowledgeFolderSaveReqVO } from '@/api/pms/kb/content/folder'

import {
  createKnowledgeFolder,
  getKnowledgeFolder,
  updateKnowledgeFolder
} from '@/api/pms/kb/content/folder'
import { PmsKnowledgeRootId } from '@/utils/constants'

defineOptions({ name: 'PmsKnowledgeFolderForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新建'}文件夹`)
const formLoading = ref(false)
const formData = ref<PmsKnowledgeFolderSaveReqVO>(getDefaultFormData())
const formRules = reactive<FormRules>({
  title: [{ required: true, message: '请输入文件夹名称', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(libraryId: number, parentId = 0, id?: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.libraryId = libraryId
  formData.value.parentId = parentId
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const folder = await getKnowledgeFolder(id)
      formData.value = {
        id: folder.id,
        libraryId: folder.libraryId,
        parentId: folder.parentId,
        title: folder.title
      }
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
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createKnowledgeFolder(formData.value)
      message.success('创建成功')
    } else {
      await updateKnowledgeFolder(formData.value)
      message.success('更新成功')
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
  formData.value = getDefaultFormData()
  formRef.value?.resetFields()
}

/** 获得默认表单数据 */
function getDefaultFormData(): PmsKnowledgeFolderSaveReqVO {
  return {
    id: undefined,
    libraryId: 0,
    parentId: PmsKnowledgeRootId,
    title: ''
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="520px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="文件夹名称" prop="title">
        <el-input v-model="formData.title" maxlength="255" placeholder="请输入文件夹名称" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
