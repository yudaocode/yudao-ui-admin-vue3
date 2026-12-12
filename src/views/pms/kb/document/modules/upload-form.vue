<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsKnowledgeDocumentCreateReqVO } from '@/api/pms/kb/content/document'

import { createKnowledgeDocument } from '@/api/pms/kb/content/document'
import { PmsKnowledgeDocumentType } from '@/utils/constants'
import {
  PmsKnowledgeRootId,
  PmsKnowledgeUploadFileSize,
  PmsKnowledgeUploadFileTypes
} from '@/views/pms/kb/utils/constants'

defineOptions({ name: 'PmsKnowledgeFileUploadForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const formData = ref<PmsKnowledgeDocumentCreateReqVO>(getDefaultFormData())
const allowedFileTypes = [...PmsKnowledgeUploadFileTypes]
const formRules = reactive<FormRules>({
  title: [{ required: true, message: '请输入文件名称', trigger: 'blur' }],
  content: [{ required: true, message: '请上传文件', trigger: 'change' }]
})

/** 打开上传弹窗，并将文件归入当前目录 */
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

/** 文件上传完成后，用文件地址填充名称和扩展名 */
function handleFileChange(value: string) {
  if (!value) return
  const fileName = decodeURIComponent(value.split('?')[0].split('/').pop() || '')
  formData.value.fileType = fileName.includes('.')
    ? fileName.split('.').pop()?.toLowerCase()
    : undefined
  if (!formData.value.title) {
    formData.value.title = fileName.replace(/\.[^.]+$/, '') || fileName
  }
  formRef.value?.clearValidate(['content', 'title'])
}

/** 文件上传完成后保存文件大小元数据 */
function handleFileSizeChange(value?: number) {
  formData.value.fileSize = value
}

/** 提交文件类型文档 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  // 提交请求
  formLoading.value = true
  try {
    await createKnowledgeDocument(formData.value)
    message.success('上传成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 获得文件文档上传表单默认数据 */
function getDefaultFormData() {
  return {
    libraryId: 0,
    folderId: PmsKnowledgeRootId,
    parentId: PmsKnowledgeRootId,
    title: '',
    type: PmsKnowledgeDocumentType.FILE as number,
    content: '',
    fileType: undefined as string | undefined,
    fileSize: undefined as number | undefined
  }
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="上传文件" width="560px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="文件" prop="content">
        <FileUpload
          v-model="formData.content"
          :max-size="PmsKnowledgeUploadFileSize"
          :accept="allowedFileTypes"
          :is-show-tip="true"
          :max-number="1"
          @update:model-value="handleFileChange"
          @update:file-size="handleFileSizeChange"
        />
      </el-form-item>
      <el-form-item label="文件名称" prop="title">
        <el-input v-model="formData.title" maxlength="255" placeholder="上传后自动填充，可修改" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
