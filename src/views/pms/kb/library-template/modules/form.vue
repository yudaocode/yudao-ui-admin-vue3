<!-- 知识库模板新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  PmsKnowledgeLibraryTemplateDocumentSaveReqVO,
  PmsKnowledgeLibraryTemplateSaveReqVO
} from '@/api/pms/kb/library/template'

import {
  createKnowledgeLibraryTemplate,
  getKnowledgeLibraryTemplate,
  updateKnowledgeLibraryTemplate
} from '@/api/pms/kb/library/template'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'PmsKnowledgeLibraryTemplateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}知识库模板`)
const formLoading = ref(false)
const formData = ref<PmsKnowledgeLibraryTemplateSaveReqVO>(getDefaultFormData())
const formRef = ref<FormInstance>()
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
  status: [{ required: true, message: '请选择模板状态', trigger: 'change' }],
  sort: [{ required: true, message: '请输入显示顺序', trigger: 'blur' }],
  documents: [{ required: true, message: '请至少添加一篇模板文档', trigger: 'change' }]
})
const documentDialogVisible = ref(false)
const documentFormRef = ref<FormInstance>()
const documentFormData = ref<PmsKnowledgeLibraryTemplateDocumentSaveReqVO>({
  title: '',
  content: ''
})
const documentFormRules = reactive<FormRules>({
  title: [{ required: true, message: '请输入文档标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入文档内容', trigger: 'change' }]
})
const editingDocumentIndex = ref(-1)

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getKnowledgeLibraryTemplate(id)
      formData.value = data
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 新增或编辑模板文档 */
function handleDocumentForm(index = -1) {
  editingDocumentIndex.value = index
  documentFormData.value =
    index >= 0 ? { ...formData.value.documents[index] } : { title: '', content: '<p></p>' }
  documentFormRef.value?.clearValidate()
  documentDialogVisible.value = true
}

/** 保存模板文档 */
async function submitDocumentForm() {
  const valid = await documentFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const document = { ...documentFormData.value }
  if (editingDocumentIndex.value < 0) {
    formData.value.documents.push(document)
  } else {
    formData.value.documents[editingDocumentIndex.value] = document
  }
  documentDialogVisible.value = false
}

/** 移除模板文档 */
async function handleDocumentRemove(index: number) {
  try {
    await message.confirm('确定删除该模板文档吗？')
  } catch {
    return
  }
  formData.value.documents.splice(index, 1)
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const documentTitles = formData.value.documents.map((document) => document.title)
  if (new Set(documentTitles).size !== documentTitles.length) {
    message.warning('模板文档标题不能重复')
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createKnowledgeLibraryTemplate(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateKnowledgeLibraryTemplate(formData.value)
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
  formData.value = getDefaultFormData()
  formRef.value?.resetFields()
}

/** 弹窗关闭时清理表单状态 */
function handleClosed() {
  documentDialogVisible.value = false
  formRef.value?.resetFields()
}

/** 获得默认表单数据 */
function getDefaultFormData(): PmsKnowledgeLibraryTemplateSaveReqVO {
  return {
    id: undefined,
    name: '',
    description: '',
    coverUrl: undefined,
    status: CommonStatusEnum.ENABLE,
    sort: 0,
    documents: []
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="900px" @closed="handleClosed">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="模板名称" prop="name">
            <ElInput
              v-model="formData.name"
              maxlength="100"
              placeholder="请输入模板名称"
              show-word-limit
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="模板状态" prop="status">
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
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="显示顺序" prop="sort">
            <ElInputNumber v-model="formData.sort" :min="0" class="!w-100%" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="模板封面" prop="coverUrl">
            <ImageUpload v-model="formData.coverUrl" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="模板简介" prop="description">
        <ElInput
          v-model="formData.description"
          :rows="3"
          maxlength="500"
          placeholder="请输入模板适用场景"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="模板文档" prop="documents">
        <div class="w-full">
          <ElTable :data="formData.documents" border row-key="title">
            <ElTableColumn align="center" label="#" type="index" width="60" />
            <ElTableColumn label="文档标题" min-width="300" prop="title" />
            <ElTableColumn align="center" label="操作" width="160">
              <template #default="scope">
                <ElButton link type="primary" @click="handleDocumentForm(scope.$index)">
                  编辑
                </ElButton>
                <ElButton link type="danger" @click="handleDocumentRemove(scope.$index)"
                  >删除</ElButton
                >
              </template>
            </ElTableColumn>
          </ElTable>
          <ElButton class="mt-12px" plain type="primary" @click="handleDocumentForm()">
            <Icon icon="ep:plus" />新增文档
          </ElButton>
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>

  <!-- 模板文档编辑 -->
  <Dialog v-model="documentDialogVisible" title="编辑模板文档" width="900px">
    <ElForm
      ref="documentFormRef"
      :model="documentFormData"
      :rules="documentFormRules"
      label-width="80px"
    >
      <ElFormItem label="文档标题" prop="title">
        <ElInput
          v-model="documentFormData.title"
          maxlength="255"
          placeholder="请输入文档标题"
          show-word-limit
        />
      </ElFormItem>
      <ElFormItem label="文档内容" prop="content">
        <Editor v-model="documentFormData.content" height="420px" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" @click="submitDocumentForm">确 定</ElButton>
      <ElButton @click="documentDialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
