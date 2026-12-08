<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="640px">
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
          <dict-tag :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE" :value="formData.source!" />
        </el-form-item>
        <el-form-item label="Token 数">{{ formData.tokens ?? '-' }}</el-form-item>
        <el-form-item v-if="isView" label="召回次数">
          <span>{{ formData.retrievalCount ?? 0 }}</span>
        </el-form-item>
        <el-form-item v-if="isView" label="状态">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="formData.status!" />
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

<script setup lang="ts">
import { DICT_TYPE } from '@/utils/dict'
import type { AiKnowledgeChunkRespVO, AiKnowledgeChunkSaveReqVO } from '@/api/ai1/knowledge/chunk'
import {
  createKnowledgeChunk,
  getKnowledgeChunk,
  updateKnowledgeChunk
} from '@/api/ai1/knowledge/chunk'

/** AI 知识库分段：查看、新增、编辑 */
defineOptions({ name: 'KnowledgeChunkForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中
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
const formRef = ref() // 表单 Ref

/** 打开弹窗 */
const open = async (type: string, id?: number, documentId?: number, documentName?: string) => {
  dialogVisible.value = true
  formType.value = type
  dialogTitle.value = type === 'view' ? '查看分段' : t('action.' + type)
  formData.value = { id: undefined, documentId, documentName, content: undefined }
  formRef.value?.resetFields()
  // 查看/修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getKnowledgeChunk(id)
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  await formRef.value.validate()
  formLoading.value = true
  try {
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
</script>
