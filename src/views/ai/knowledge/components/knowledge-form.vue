<!-- 知识库新增、编辑和查看表单：基本信息、检索、解析三个页签，详情时只读 -->
<script setup lang="ts">
import type { AiKnowledgeSaveReqVO } from '@/api/ai/knowledge'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { createKnowledgeMy, getKnowledge, updateKnowledgeMy } from '@/api/ai/knowledge'
import {
  DICT_TYPE,
  CommonStatusEnum,
  AiModelTypeEnum,
  KnowledgeDedupStrategyEnum,
  KnowledgeFusionStrategyEnum,
  KnowledgeParseEngineEnum,
  KnowledgeRetrievalModeEnum
} from '@/utils/constants'
import { ModelSelect } from '@/views/ai/model/components'
import {
  getDefaultDedupConfig,
  getDefaultParseConfig,
  getDefaultSearchConfig
} from '@/views/ai/utils'

defineOptions({ name: 'KnowledgeForm' })

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看知识库'
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}知识库`
})
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 只读查看（管理、市场）
const activeTab = ref('basic')
const formRef = ref<FormInstance>()

/** 默认表单数据 */
function createDefaultFormData(): Partial<AiKnowledgeSaveReqVO> {
  return {
    id: undefined,
    avatar: undefined,
    name: '',
    description: undefined,
    status: CommonStatusEnum.ENABLE,
    embeddingModelId: undefined,
    rerankModelId: undefined,
    ocrModelId: undefined,
    retrievalMode: KnowledgeRetrievalModeEnum.VECTOR,
    searchConfig: getDefaultSearchConfig(),
    parseConfig: getDefaultParseConfig(),
    dedupConfig: getDefaultDedupConfig()
  }
}
const formData = ref<Partial<AiKnowledgeSaveReqVO>>(createDefaultFormData())

const needOcrModel = computed(
  () =>
    formData.value.parseConfig?.imageExtractEnabled && formData.value.parseConfig?.imageOcrEnabled
)
const formRules = reactive({
  name: [{ required: true, message: '请输入知识库名称', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
  embeddingModelId: [{ required: true, message: '请选择向量模型', trigger: 'change' }],
  ocrModelId: [
    {
      validator: (_rule: any, value: any, callback: any) => {
        needOcrModel.value && !value ? callback(new Error('请选择图片 OCR 模型')) : callback()
      },
      trigger: 'change'
    }
  ]
})

const isKeyword = computed(
  () => formData.value.retrievalMode === KnowledgeRetrievalModeEnum.KEYWORD
)
const isHybrid = computed(() => formData.value.retrievalMode === KnowledgeRetrievalModeEnum.HYBRID)
const isDocling = computed(
  () => formData.value.parseConfig?.engine === KnowledgeParseEngineEnum.DOCLING
)
/** 字段所在页签，用于校验失败时自动切换 */
function getFieldTab(field: string) {
  if (
    ['embeddingModelId', 'rerankModelId', 'retrievalMode'].includes(field) ||
    field.startsWith('searchConfig')
  ) {
    return 'search'
  }
  if (field === 'ocrModelId' || field.startsWith('parseConfig')) {
    return 'parse'
  }
  return 'basic'
}

/** 打开弹窗 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  activeTab.value = 'basic'
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getKnowledge(id)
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
  const valid = await formRef.value?.validate((_valid, fields) => {
    const first = Object.keys(fields || {})[0]
    if (first) {
      activeTab.value = getFieldTab(first)
    }
  })
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as AiKnowledgeSaveReqVO
    if (formType.value === 'create') {
      await createKnowledgeMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateKnowledgeMy(data)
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
  formData.value = createDefaultFormData()
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="720px">
    <ElTabs v-model="activeTab" class="knowledge-form-tabs">
      <ElTabPane label="基本信息" name="basic" />
      <ElTabPane label="检索" name="search" />
      <ElTabPane label="解析" name="parse" />
    </ElTabs>
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
      :disabled="formType === 'detail'"
    >
      <!-- 基本信息 -->
      <div v-show="activeTab === 'basic'">
        <ElFormItem label="头像" prop="avatar">
          <ImageUpload v-model="formData.avatar" height="60px" width="60px" />
        </ElFormItem>
        <ElFormItem label="名称" prop="name">
          <ElInput v-model="formData.name" placeholder="请输入知识库名称" />
        </ElFormItem>
        <ElFormItem label="描述" prop="description">
          <ElInput
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入知识库描述"
          />
        </ElFormItem>
        <ElFormItem label="状态" prop="status">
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
        <ElDivider content-position="left">文档上传／排重</ElDivider>
        <ElFormItem label="去重策略" prop="dedupConfig.strategy">
          <template #label>
            <Tooltip
              message="只影响之后的导入；导入预览和提交复查都读这份设置。"
              title="去重策略"
            />
          </template>
          <ElSelect v-model="formData.dedupConfig!.strategy" class="!w-full">
            <ElOption
              v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_DEDUP_STRATEGY)"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem
          v-if="formData.dedupConfig!.strategy !== KnowledgeDedupStrategyEnum.NONE"
          label="冲突动作"
          prop="dedupConfig.action"
        >
          <ElSelect v-model="formData.dedupConfig!.action" class="!w-full">
            <ElOption
              v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_DEDUP_ACTION)"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
      </div>

      <!-- 检索 -->
      <div v-show="activeTab === 'search'">
        <ElFormItem label="检索模式" prop="retrievalMode">
          <ElRadioGroup v-model="formData.retrievalMode">
            <ElRadioButton
              v-for="item in getStringDictOptions(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE)"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="向量模型" prop="embeddingModelId">
          <ModelSelect
            v-model="formData.embeddingModelId"
            :type="AiModelTypeEnum.EMBEDDING"
            placeholder="请选择向量模型"
            clearable
            class="!w-full"
          />
        </ElFormItem>
        <ElFormItem label="重排模型" prop="rerankModelId">
          <ModelSelect
            v-model="formData.rerankModelId"
            :type="AiModelTypeEnum.RERANK"
            placeholder="不使用重排"
            clearable
            class="!w-full"
          />
        </ElFormItem>
        <ElFormItem label="Top K" prop="searchConfig.topK">
          <ElInputNumber v-model="formData.searchConfig!.topK" :min="1" :max="100" />
        </ElFormItem>
        <ElFormItem v-if="!isKeyword" label="相似度阈值" prop="searchConfig.similarityThreshold">
          <template #label>
            <Tooltip message="0 为不过滤" title="相似度阈值" />
          </template>
          <ElInputNumber
            v-model="formData.searchConfig!.similarityThreshold"
            :min="0"
            :max="1"
            :step="0.05"
            :precision="2"
          />
        </ElFormItem>
        <ElFormItem label="相邻段数" prop="searchConfig.neighborChunkCount">
          <template #label>
            <Tooltip message="相邻上下文段数：命中分段的前后各 N 段" title="相邻段数" />
          </template>
          <ElInputNumber v-model="formData.searchConfig!.neighborChunkCount" :min="0" :max="3" />
        </ElFormItem>
        <ElFormItem label="召回候选上限" prop="searchConfig.recallCandidateCount">
          <template #label>
            <Tooltip message="每路召回的候选上限" title="召回候选上限" />
          </template>
          <ElInputNumber
            v-model="formData.searchConfig!.recallCandidateCount"
            :min="1"
            :max="500"
          />
        </ElFormItem>
        <template v-if="isHybrid">
          <ElFormItem label="融合策略" prop="searchConfig.fusionStrategy">
            <ElSelect v-model="formData.searchConfig!.fusionStrategy" class="!w-full">
              <ElOption
                v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY)"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem
            v-if="formData.searchConfig!.fusionStrategy === KnowledgeFusionStrategyEnum.RRF"
            label="RRF K"
            prop="searchConfig.rrfK"
          >
            <ElInputNumber v-model="formData.searchConfig!.rrfK" :min="1" :max="200" />
          </ElFormItem>
          <ElFormItem v-else label="向量权重" prop="searchConfig.denseWeight">
            <ElInputNumber
              v-model="formData.searchConfig!.denseWeight"
              :min="0"
              :max="1"
              :step="0.1"
              :precision="2"
            />
          </ElFormItem>
        </template>
        <ElFormItem
          v-if="formData.rerankModelId"
          label="重排候选数"
          prop="searchConfig.rerankCandidateCount"
        >
          <ElInputNumber
            v-model="formData.searchConfig!.rerankCandidateCount"
            :min="1"
            :max="200"
          />
        </ElFormItem>
      </div>

      <!-- 解析 -->
      <div v-show="activeTab === 'parse'">
        <ElFormItem label="解析引擎" prop="parseConfig.engine">
          <template #label>
            <span>解析引擎</span>
            <ElTooltip placement="top">
              <template #content>
                <div class="max-w-320px leading-20px">
                  <div>Tika：直接读取文档正文，无需独立服务；PDF 内图片可由 PDFBox 提取。</div>
                  <div>
                    Docling：独立解析服务，可配置扫描页 OCR
                    与表格结构识别；服务地址、超时等由部署配置管理，此处不可编辑。
                  </div>
                </div>
              </template>
              <Icon icon="ep:question-filled" class="relative top-1px ml-1px" />
            </ElTooltip>
          </template>
          <ElRadioGroup v-model="formData.parseConfig!.engine">
            <ElRadioButton
              v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_PARSE_ENGINE)"
              :key="item.value"
              :value="item.value"
            >
              {{ item.value === KnowledgeParseEngineEnum.BUILTIN ? 'Tika' : item.label }}
            </ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="提取图片" prop="parseConfig.imageExtractEnabled">
          <ElSwitch v-model="formData.parseConfig!.imageExtractEnabled" />
        </ElFormItem>
        <ElFormItem label="图片文字识别" prop="parseConfig.imageOcrEnabled">
          <template #label>
            <Tooltip
              message="对提取出的图片调用下方 OCR 模型识别文字，Tika 与 Docling 都适用"
              title="图片文字识别"
            />
          </template>
          <ElSwitch
            v-model="formData.parseConfig!.imageOcrEnabled"
            :disabled="!formData.parseConfig!.imageExtractEnabled"
          />
        </ElFormItem>
        <ElFormItem label="图片 OCR 模型" prop="ocrModelId">
          <ModelSelect
            v-model="formData.ocrModelId"
            :type="AiModelTypeEnum.OCR"
            :disabled="!needOcrModel"
            placeholder="请选择图片 OCR 模型"
            clearable
            class="!w-full"
          />
        </ElFormItem>
        <template v-if="isDocling">
          <ElFormItem label="扫描页 OCR" prop="parseConfig.ocrEnabled">
            <template #label>
              <Tooltip message="由 Docling 识别扫描版 PDF、图片页面中的文字" title="扫描页 OCR" />
            </template>
            <ElSwitch v-model="formData.parseConfig!.ocrEnabled" />
          </ElFormItem>
          <ElFormItem label="表格结构识别" prop="parseConfig.tableStructureEnabled">
            <ElSwitch v-model="formData.parseConfig!.tableStructureEnabled" />
          </ElFormItem>
        </template>
      </div>
    </ElForm>
    <template #footer>
      <ElButton
        v-if="formType !== 'detail'"
        @click="submitForm"
        type="primary"
        :disabled="formLoading"
      >
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
