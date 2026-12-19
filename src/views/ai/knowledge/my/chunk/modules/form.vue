<!-- 知识库分段查看、新增和编辑表单 -->
<script setup lang="ts">
import type { AiKnowledgeChunkRespVO, AiKnowledgeChunkSaveReqVO } from '@/api/ai/knowledge/chunk'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE } from '@/utils/constants'
import {
  createKnowledgeChunk,
  getKnowledgeChunk,
  updateKnowledgeChunk
} from '@/api/ai/knowledge/chunk'

defineOptions({ name: 'KnowledgeChunkForm' })

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => {
  if (isView.value) {
    return '查看分段'
  }
  return `${formType.value === 'create' ? '新增' : '编辑'}分段`
})
const formLoading = ref(false)
const formType = ref('') // 表单的类型：view - 查看；create - 新增；update - 修改
const isView = computed(() => formType.value === 'view')
const formData = ref<Partial<AiKnowledgeChunkRespVO>>({
  id: undefined,
  documentId: undefined,
  content: undefined
})
const formRules = reactive({
  content: [{ required: true, message: '分段内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(type: string, id?: number, documentId?: number, documentName?: string) {
  dialogVisible.value = true
  formType.value = type
  formData.value = { id: undefined, documentId, documentName, content: undefined }
  formRef.value?.resetFields()
  // 查看/修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getKnowledgeChunk(id)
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
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as AiKnowledgeChunkSaveReqVO
    if (formType.value === 'create') {
      await createKnowledgeChunk(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateKnowledgeChunk(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="640px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="90px"
      v-loading="formLoading"
    >
      <el-form-item label="所属文档">
        <span>{{ formData.documentName || `文档#${formData.documentId}` }}</span>
      </el-form-item>
      <template v-if="formType !== 'create'">
        <el-form-item label="来源">
          <DictTag :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE" :value="formData.source!" />
        </el-form-item>
        <el-form-item label="Token 数">{{ formData.tokens }}</el-form-item>
        <el-form-item v-if="isView" label="召回次数">
          <span>{{ formData.retrievalCount ?? 0 }}</span>
        </el-form-item>
        <el-form-item v-if="isView" label="状态">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="formData.status!" />
        </el-form-item>
      </template>
      <el-form-item label="分段内容" prop="content">
        <div v-if="isView" class="w-full whitespace-pre-wrap break-all">{{ formData.content }}</div>
        <el-input
          v-else
          v-model="formData.content"
          type="textarea"
          :rows="8"
          placeholder="请输入分段内容"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button v-if="!isView" @click="submitForm" type="primary" :disabled="formLoading">
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">{{ isView ? '关 闭' : '取 消' }}</el-button>
    </template>
  </Dialog>
</template>
