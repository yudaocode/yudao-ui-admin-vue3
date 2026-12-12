<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsKnowledgeDocumentUpdateReqVO } from '@/api/pms/kb/content/document'

import { getKnowledgeDocument, updateKnowledgeDocument } from '@/api/pms/kb/content/document'
import { PmsKnowledgeDocumentType } from '@/utils/constants'
import { PmsKnowledgeUploadFileSize } from '@/views/pms/kb/utils/constants'

import KnowledgeDocumentLabelSelect from './document-label-select.vue'

/** 文档修改表单数据：type 为页面独有字段，用于区分文件与富文本 */
type DocumentFormData = Omit<Partial<PmsKnowledgeDocumentUpdateReqVO>, 'labelIds'> & {
  type: number
  labelIds: number[]
}

defineOptions({ name: 'PmsKnowledgeDocumentUpdateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const previewing = ref(false) // 富文本只读预览
const formData = ref<DocumentFormData>(getDefaultFormData())
const formRules = reactive<FormRules>({
  content: [{ required: true, message: '请输入文档内容', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  previewing.value = false
  formData.value = getDefaultFormData()
  formRef.value?.resetFields()
  formLoading.value = true
  try {
    const document = await getKnowledgeDocument(id)
    formData.value = {
      id: document.id,
      title: document.title,
      content: document.content || document.previewUrl || '',
      type: document.type,
      labelIds: document.labelIds ?? [],
      fileType: document.fileType,
      fileSize: document.fileSize
    }
  } finally {
    formLoading.value = false
  }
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
    await updateKnowledgeDocument({
      id: formData.value.id!,
      title: formData.value.title,
      content: formData.value.content,
      labelIds: formData.value.labelIds,
      fileType: formData.value.fileType,
      fileSize: formData.value.fileSize
    })
    message.success('更新成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 获得表单默认数据 */
function getDefaultFormData(): DocumentFormData {
  return {
    id: undefined as number | undefined,
    title: '',
    content: '',
    type: PmsKnowledgeDocumentType.RICH_TEXT as number,
    labelIds: [] as number[],
    fileType: undefined as string | undefined,
    fileSize: undefined as number | undefined
  }
}

/** 文件重新上传后更新文件大小元数据 */
function handleFileSizeChange(value?: number) {
  formData.value.fileSize = value
}

/** 文件替换后同步扩展名元数据 */
function handleFileChange(value: string) {
  if (!value) return
  const fileName = decodeURIComponent(value.split('?')[0].split('/').pop() || '')
  formData.value.fileType = fileName.includes('.')
    ? fileName.split('.').pop()?.toLowerCase()
    : undefined
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" default-fullscreen fullscreen title="编辑文档">
    <template #title>
      <div class="w-full flex items-center justify-between pr-64px">
        <span>编辑文档</span>
        <div class="flex items-center gap-12px">
          <el-button :loading="formLoading" type="primary" @click="submitForm">保存</el-button>
          <el-button class="!ml-0" @click="previewing = !previewing">
            {{ previewing ? '返回编辑' : '预览' }}
          </el-button>
          <el-button class="!ml-0" @click="dialogVisible = false">取消</el-button>
        </div>
      </div>
    </template>
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="0"
      class="w-full"
    >
      <el-form-item class="!mb-16px" prop="title">
        <el-input v-model="formData.title" maxlength="255" placeholder="请输入文档标题" />
      </el-form-item>
      <el-form-item class="!mb-16px" label="标签">
        <KnowledgeDocumentLabelSelect v-model="formData.labelIds" />
      </el-form-item>
      <el-form-item
        v-if="formData.type === PmsKnowledgeDocumentType.RICH_TEXT"
        class="!mb-0"
        prop="content"
      >
        <div
          v-if="previewing"
          class="pms-knowledge-rich-text"
          v-dompurify-html="formData.content || '<p>暂无内容</p>'"
        ></div>
        <div v-else class="w-full min-w-0">
          <Editor class="w-full" v-model="formData.content" height="calc(100vh - 120px)" />
        </div>
      </el-form-item>
      <el-form-item v-else class="!mb-0" prop="content">
        <FileUpload
          v-model="formData.content"
          :max-size="PmsKnowledgeUploadFileSize"
          :max-number="1"
          @update:model-value="handleFileChange"
          @update:file-size="handleFileSizeChange"
        />
      </el-form-item>
    </el-form>
  </Dialog>
</template>
