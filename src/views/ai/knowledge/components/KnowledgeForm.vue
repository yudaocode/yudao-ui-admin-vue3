<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="720px">
    <el-tabs v-model="activeTab" class="knowledge-form-tabs">
      <el-tab-pane label="基本信息" name="basic" />
      <el-tab-pane label="检索" name="search" />
      <el-tab-pane label="解析" name="parse" />
    </el-tabs>
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <!-- 基本信息 -->
      <div v-show="activeTab === 'basic'">
        <el-form-item label="头像" prop="avatar">
          <UploadImg v-model="formData.avatar" height="60px" width="60px" />
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="formData.name" placeholder="请输入知识库名称" />
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入知识库描述"
          />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="formData.status">
            <el-radio
              v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
              :key="dict.value"
              :value="dict.value"
            >
              {{ dict.label }}
            </el-radio>
          </el-radio-group>
        </el-form-item>
        <el-divider content-position="left">文档上传／排重</el-divider>
        <el-form-item label="去重策略" prop="dedupConfig.strategy">
          <template #label>
            <Tooltip
              message="只影响之后的导入；导入预览和提交复查都读这份设置。"
              title="去重策略"
            />
          </template>
          <el-select v-model="formData.dedupConfig!.strategy" class="!w-full">
            <el-option
              v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_DEDUP_STRATEGY)"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item
          v-if="formData.dedupConfig!.strategy !== KnowledgeDedupStrategyEnum.NONE"
          label="冲突动作"
          prop="dedupConfig.action"
        >
          <el-select v-model="formData.dedupConfig!.action" class="!w-full">
            <el-option
              v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_DEDUP_ACTION)"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
      </div>

      <!-- 检索 -->
      <div v-show="activeTab === 'search'">
        <el-form-item label="检索模式" prop="retrievalMode">
          <el-radio-group v-model="formData.retrievalMode">
            <el-radio-button
              v-for="item in getStrDictOptions(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE)"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="向量模型" prop="embeddingModelId">
          <el-select
            v-model="formData.embeddingModelId"
            placeholder="请选择向量模型"
            clearable
            class="!w-full"
          >
            <el-option
              v-for="item in embeddingModelList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="重排模型" prop="rerankModelId">
          <el-select
            v-model="formData.rerankModelId"
            placeholder="不使用重排"
            clearable
            class="!w-full"
          >
            <el-option
              v-for="item in rerankModelList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="Top K" prop="searchConfig.topK">
          <el-input-number v-model="formData.searchConfig!.topK" :min="1" :max="100" />
        </el-form-item>
        <el-form-item v-if="!isKeyword" label="相似度阈值" prop="searchConfig.similarityThreshold">
          <template #label>
            <Tooltip message="0 为不过滤" title="相似度阈值" />
          </template>
          <el-input-number
            v-model="formData.searchConfig!.similarityThreshold"
            :min="0"
            :max="1"
            :step="0.05"
            :precision="2"
          />
        </el-form-item>
        <el-form-item label="相邻段数" prop="searchConfig.neighborChunkCount">
          <template #label>
            <Tooltip message="相邻上下文段数：命中分段的前后各 N 段" title="相邻段数" />
          </template>
          <el-input-number v-model="formData.searchConfig!.neighborChunkCount" :min="0" :max="3" />
        </el-form-item>
        <!-- TODO @AI：貌似选项也不多，是不是不用高级折叠了； -->
        <div class="mb-12px ml-120px">
          <el-link type="primary" underline="never" @click="advancedVisible = !advancedVisible">
            高级设置
            <Icon :icon="advancedVisible ? 'ep:arrow-up' : 'ep:arrow-down'" class="ml-4px" />
          </el-link>
          <span
            v-if="!advancedVisible"
            class="ml-12px text-12px text-[var(--el-text-color-secondary)]"
          >
            {{ advancedSummary }}
          </span>
        </div>
        <template v-if="advancedVisible">
          <el-form-item label="召回候选上限" prop="searchConfig.recallCandidateCount">
            <template #label>
              <Tooltip message="每路召回的候选上限" title="召回候选上限" />
            </template>
            <el-input-number
              v-model="formData.searchConfig!.recallCandidateCount"
              :min="1"
              :max="500"
            />
          </el-form-item>
          <template v-if="isHybrid">
            <el-form-item label="融合策略" prop="searchConfig.fusionStrategy">
              <el-select v-model="formData.searchConfig!.fusionStrategy" class="!w-full">
                <el-option
                  v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY)"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
            <el-form-item
              v-if="formData.searchConfig!.fusionStrategy === KnowledgeFusionStrategyEnum.RRF"
              label="RRF K"
              prop="searchConfig.rrfK"
            >
              <el-input-number v-model="formData.searchConfig!.rrfK" :min="1" :max="200" />
            </el-form-item>
            <el-form-item v-else label="向量权重" prop="searchConfig.denseWeight">
              <el-input-number
                v-model="formData.searchConfig!.denseWeight"
                :min="0"
                :max="1"
                :step="0.1"
                :precision="2"
              />
            </el-form-item>
          </template>
          <el-form-item
            v-if="formData.rerankModelId"
            label="重排候选数"
            prop="searchConfig.rerankCandidateCount"
          >
            <el-input-number
              v-model="formData.searchConfig!.rerankCandidateCount"
              :min="1"
              :max="200"
            />
          </el-form-item>
        </template>
      </div>

      <!-- 解析 -->
      <div v-show="activeTab === 'parse'">
        <el-form-item label="解析引擎" prop="parseConfig.engine">
          <template #label>
            <Tooltip
              message="独立服务的地址、超时等由部署配置管理，此处不可编辑。"
              title="解析引擎"
            />
          </template>
          <el-radio-group v-model="formData.parseConfig!.engine">
            <el-radio-button
              v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_PARSE_ENGINE)"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </el-radio-button>
          </el-radio-group>
          <!-- TODO @AI：不用这样的提示，我们文档里写了； -->
          <div
            v-if="isDocling"
            class="mt-4px w-full text-12px text-[var(--el-text-color-secondary)]"
          >
            Docling 需在部署配置中启用；未启用或不可用时文档处理会失败，可切回内置解析
          </div>
        </el-form-item>
        <template v-if="isDocling">
          <el-form-item label="扫描页 OCR" prop="parseConfig.ocrEnabled">
            <el-switch v-model="formData.parseConfig!.ocrEnabled" />
          </el-form-item>
          <el-form-item label="表格结构识别" prop="parseConfig.tableStructureEnabled">
            <el-switch v-model="formData.parseConfig!.tableStructureEnabled" />
          </el-form-item>
        </template>
        <!-- TODO @AI：是不是放到前面，不要折叠开启，每次有点怪；  -->
        <el-form-item label="提取图片" prop="parseConfig.imageExtractEnabled">
          <el-switch v-model="formData.parseConfig!.imageExtractEnabled" />
        </el-form-item>
        <el-form-item
          v-if="formData.parseConfig!.imageExtractEnabled"
          label="图片文字识别"
          prop="parseConfig.imageOcrEnabled"
        >
          <el-switch v-model="formData.parseConfig!.imageOcrEnabled" />
        </el-form-item>
        <!-- TODO @AI：这个 ocr 模型，到底在 docling 里，还是在我们外部解析，需要对齐下； -->
        <el-form-item
          v-if="formData.parseConfig!.imageExtractEnabled && formData.parseConfig!.imageOcrEnabled"
          label="图片 OCR 模型"
          prop="ocrModelId"
        >
          <el-select
            v-model="formData.ocrModelId"
            placeholder="请选择图片 OCR 模型"
            clearable
            class="!w-full"
          >
            <el-option
              v-for="item in ocrModelList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </div>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { getIntDictOptions, getStrDictOptions, DICT_TYPE } from '@/utils/dict'
import { KnowledgeApi, KnowledgeVO } from '@/api/ai/knowledge'
import { CommonStatusEnum } from '@/utils/constants'
import { ModelApi, ModelVO } from '@/api/ai/model'
import { AiModelTypeEnum } from '../../utils/constants'
import {
  getDefaultDedupConfig,
  getDefaultParseConfig,
  getDefaultSearchConfig,
  KNOWLEDGE_OCR_MODEL_TYPE,
  KnowledgeDedupStrategyEnum,
  KnowledgeFusionStrategyEnum,
  KnowledgeParseEngineEnum,
  KnowledgeRetrievalModeEnum
} from '../constants'

/** AI 知识库表单：居中弹窗，基本信息／检索／解析三个页签 */
defineOptions({ name: 'KnowledgeForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const activeTab = ref('basic') // 当前页签
const advancedVisible = ref(false) // 检索页签的高级设置是否展开
const formRef = ref() // 表单 Ref
const embeddingModelList = ref<ModelVO[]>([]) // 向量模型选项
const rerankModelList = ref<ModelVO[]>([]) // 重排模型选项
const ocrModelList = ref<ModelVO[]>([]) // 图片 OCR 模型选项

const createDefaultFormData = (): KnowledgeVO => ({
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
})
const formData = ref<KnowledgeVO>(createDefaultFormData())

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
const advancedSummary = computed(() => {
  const config = formData.value.searchConfig!
  const parts = [`候选 ${config.recallCandidateCount}`]
  if (isHybrid.value) {
    parts.push(
      config.fusionStrategy === KnowledgeFusionStrategyEnum.RRF
        ? `RRF K ${config.rrfK}`
        : `向量权重 ${config.denseWeight}`
    )
  }
  if (formData.value.rerankModelId) {
    parts.push(`重排候选 ${config.rerankCandidateCount}`)
  }
  return parts.join(' · ')
})

/** 字段所在页签，用于校验失败时自动切换 */
const getFieldTab = (field: string) => {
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
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  activeTab.value = 'basic'
  advancedVisible.value = false
  resetForm()
  // 获取模型列表
  // TODO @AI：为什么不使用 modelselect 呀！
  const [embedding, rerank, ocr] = await Promise.all([
    ModelApi.getModelSimpleList(AiModelTypeEnum.EMBEDDING),
    ModelApi.getModelSimpleList(AiModelTypeEnum.RERANK),
    ModelApi.getModelSimpleList(KNOWLEDGE_OCR_MODEL_TYPE)
  ])
  embeddingModelList.value = embedding
  rerankModelList.value = rerank
  ocrModelList.value = ocr
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const data = await KnowledgeApi.getKnowledge(id)
      formData.value = {
        ...createDefaultFormData(),
        ...data,
        // TODO @AI：按照项目的习惯，是不是不用 createDefaultFormData、getDefaultSearchConfig 这些，直接赋值就好了；
        searchConfig: { ...getDefaultSearchConfig(), ...data.searchConfig },
        parseConfig: { ...getDefaultParseConfig(), ...data.parseConfig },
        dedupConfig: { ...getDefaultDedupConfig(), ...data.dedupConfig }
      }
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单：失败时切到所在页签
  const valid = await formRef.value
    .validate((_valid: boolean, fields: Record<string, any>) => {
      const first = Object.keys(fields || {})[0]
      if (first) {
        activeTab.value = getFieldTab(first)
      }
    })
    .catch(() => false)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const form = formData.value
    // 只提交保存字段；用户侧不提交公开状态，关闭提取图片或 OCR 开关时模型选择保留
    // TODO @AI：可以直接用么？减少这种冗余的赋值；
    const data: KnowledgeVO = {
      id: form.id,
      name: form.name,
      description: form.description,
      avatar: form.avatar,
      status: form.status,
      embeddingModelId: form.embeddingModelId,
      rerankModelId: form.rerankModelId,
      ocrModelId: form.ocrModelId,
      retrievalMode: form.retrievalMode,
      searchConfig: form.searchConfig,
      parseConfig: form.parseConfig,
      dedupConfig: form.dedupConfig
    }
    if (formType.value === 'create') {
      await KnowledgeApi.createKnowledgeMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await KnowledgeApi.updateKnowledgeMy(data)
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
const resetForm = () => {
  formData.value = createDefaultFormData()
  formRef.value?.resetFields()
}
</script>
