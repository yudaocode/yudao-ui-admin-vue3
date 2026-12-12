<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsKnowledgeDocumentCreateReqVO } from '@/api/pms/kb/content/document'

import { createKnowledgeDocument } from '@/api/pms/kb/content/document'
import { PmsKnowledgeDocumentType } from '@/utils/constants'
import { PmsKnowledgeRootId } from '@/views/pms/kb/utils/constants'

defineOptions({ name: 'PmsKnowledgeDocumentCreateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<PmsKnowledgeDocumentCreateReqVO>(getDefaultFormData())
const formRules = reactive<FormRules>({
  title: [{ required: true, message: '请输入文档名称', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(libraryId: number, folderId = PmsKnowledgeRootId, parentId = PmsKnowledgeRootId) {
  dialogVisible.value = true
  formData.value = {
    ...getDefaultFormData(),
    libraryId,
    folderId,
    parentId
  }
  formRef.value?.resetFields()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  // 提交请求
  formLoading.value = true
  try {
    await createKnowledgeDocument(formData.value)
    message.success('创建成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 获得表单默认数据 */
function getDefaultFormData() {
  return {
    libraryId: 0,
    folderId: PmsKnowledgeRootId,
    parentId: PmsKnowledgeRootId,
    title: '',
    type: PmsKnowledgeDocumentType.RICH_TEXT as number
  }
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="新建文档" width="520px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="文档名称" prop="title">
        <el-input v-model="formData.title" maxlength="255" placeholder="请输入文档名称" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
