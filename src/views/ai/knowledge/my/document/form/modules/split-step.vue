<script lang="ts" setup>
import type { AiKnowledgeDocumentImportPreviewRespVO } from '@/api/ai/knowledge/document'
import type { AiKnowledgeRespVO } from '@/api/ai/knowledge'
import type { FormInstance } from 'element-plus'

import { computed, getCurrentInstance, inject, onMounted, PropType, ref, watch } from 'vue'

import { Icon } from '@/components/icon'
import { estimateSplitCalls, splitContent } from '@/api/ai/knowledge/chunk'
import { useMessage } from '@/hooks/web/useMessage'
import {
  createKnowledgeDocumentList,
  previewKnowledgeDocumentImport,
  rechunkKnowledgeDocument,
  updateKnowledgeDocument
} from '@/api/ai/knowledge/document'
import { ModelSelect } from '@/views/ai/model/components'
import {
  AiModelTypeEnum,
  DICT_TYPE,
  KnowledgeChunkStrategyEnum,
  KnowledgeImportResultEnum,
  KnowledgeParseEngineEnum
} from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import {
  getDefaultParseConfig,
  KnowledgeDelimiterPresets,
  KnowledgeImportResultOptions,
  KnowledgeRegexPresets
} from '@/views/ai/utils'

const props = defineProps({
  modelValue: {
    type: Object as PropType<any>,
    required: true
  },
  knowledge: {
    type: Object as PropType<AiKnowledgeRespVO>,
    default: undefined
  }
})

const emit = defineEmits<{
  'update:modelValue': [val: any]
}>()
const message = useMessage()
const parent = inject('parent', null)

const modelData = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const splitLoading = ref(false)
const currentFile = ref<any>(null)
const submitLoading = ref(false)
const ruleFormRef = ref<FormInstance>()
const previewVisible = ref(false) // 导入预览弹窗
const previewList = ref<AiKnowledgeDocumentImportPreviewRespVO[]>([]) // 最近一次导入预览的结果，与 modelData.list 顺序一一对应
const previewChanged = ref(false) // 是否因提交时结果变化而重新预览

const ruleRules = {
  chunkMaxTokens: [{ required: true, message: '请输入 Token 上限', trigger: 'change' }],
  delimiter: [{ required: true, message: '请输入分隔符', trigger: 'blur' }],
  chunkRegex: [
    { required: true, message: '请输入正则表达式', trigger: 'blur' },
    { max: 200, message: '正则表达式最长 200 字符', trigger: 'blur' }
  ],
  chunkModelId: [{ required: true, message: '请选择分段模型', trigger: 'change' }],
  chunkOverlapTokens: [
    {
      // 0 ≤ 分段重叠 < Token 上限
      validator: (_rule: any, value: any, callback: any) => {
        value != null && value !== '' && value >= Number(modelData.value.chunkMaxTokens)
          ? callback(new Error('分段重叠必须小于 Token 上限'))
          : callback()
      },
      trigger: 'change'
    }
  ]
}

const parseSummary = computed(() => {
  const config = { ...getDefaultParseConfig(), ...props.knowledge?.parseConfig }
  const parts = [config.engine === KnowledgeParseEngineEnum.DOCLING ? 'Docling' : 'Tika']
  if (config.engine === KnowledgeParseEngineEnum.DOCLING) {
    parts.push(`扫描页 OCR ${config.ocrEnabled ? '开' : '关'}`)
    parts.push(`表格结构识别 ${config.tableStructureEnabled ? '开' : '关'}`)
  }
  parts.push(`提取图片 ${config.imageExtractEnabled ? '开' : '关'}`)
  if (config.imageExtractEnabled) {
    parts.push(`图片文字识别 ${config.imageOcrEnabled ? '开' : '关'}`)
  }
  return parts.join(' · ')
}) // 解析设置只读摘要：未配置的字段按默认值展示
const parseEngineTip = computed(() =>
  (props.knowledge?.parseConfig?.engine ?? getDefaultParseConfig().engine) ===
  KnowledgeParseEngineEnum.DOCLING
    ? 'Docling：独立解析服务，可配置扫描页 OCR 与表格结构识别'
    : 'Tika：直接读取文档正文，无需独立服务；PDF 内图片可由 PDFBox 提取'
)
const dedupSummary = computed(() => {
  // 以本次预览实际使用的设置为准（进入页面后设置可能被修改）
  const config = props.knowledge?.dedupConfig
  const preview = previewList.value[0]
  const strategy = getDictLabel(
    DICT_TYPE.AI_KNOWLEDGE_DEDUP_STRATEGY,
    preview?.dedupStrategy ?? config?.strategy
  )
  const action = getDictLabel(
    DICT_TYPE.AI_KNOWLEDGE_DEDUP_ACTION,
    preview?.dedupAction ?? config?.action
  )
  return `${strategy || '按内容'} + ${action || '拒绝'}`
})
const previewCounts = computed(() => {
  const counts: Record<string, number> = {}
  previewList.value.forEach((item) => {
    counts[item.result] = (counts[item.result] || 0) + 1
  })
  return counts
})
const hasReject = computed(() =>
  previewList.value.some((item) => item.result === KnowledgeImportResultEnum.REJECT)
)

/** 当前分段规则 */
function getRule() {
  return {
    chunkStrategy: modelData.value.chunkStrategy,
    chunkMaxTokens: Number(modelData.value.chunkMaxTokens),
    chunkOverlapTokens: modelData.value.chunkOverlapTokens,
    delimiter:
      modelData.value.chunkStrategy === KnowledgeChunkStrategyEnum.DELIMITER
        ? modelData.value.delimiter
        : undefined,
    chunkRegex:
      modelData.value.chunkStrategy === KnowledgeChunkStrategyEnum.REGEX
        ? modelData.value.chunkRegex
        : undefined,
    chunkModelId:
      modelData.value.chunkStrategy === KnowledgeChunkStrategyEnum.SMART
        ? modelData.value.chunkModelId
        : undefined
  }
}

/** 智能分段预计调用模型次数：只解析、不调用模型；非智能分段或失败时不展示 */
const smartEstimatedCalls = ref<number | undefined>(undefined)
/** 加载智能分段的预计调用次数 */
async function loadSmartEstimate() {
  const file = currentFile.value
  if (
    modelData.value.chunkStrategy !== KnowledgeChunkStrategyEnum.SMART ||
    !modelData.value.chunkModelId ||
    !file?.url
  ) {
    smartEstimatedCalls.value = undefined
    return
  }
  try {
    const resp = await estimateSplitCalls({
      knowledgeId: modelData.value.knowledgeId,
      url: file.url,
      ...getRule()
    })
    smartEstimatedCalls.value = resp?.estimatedModelCalls
  } catch {
    smartEstimatedCalls.value = undefined
  }
}

watch(
  () => [
    modelData.value.chunkStrategy,
    modelData.value.chunkModelId,
    modelData.value.chunkMaxTokens,
    currentFile.value?.url
  ],
  loadSmartEstimate
)

/** 选择文件 */
async function selectFile(index: number) {
  currentFile.value = modelData.value.list[index]
  await loadSplitPreview(currentFile.value)
}

/** 获取文件分段预览 */
async function loadSplitPreview(file: any) {
  if (!file || !file.url) {
    message.warning('文件 URL 不存在')
    return
  }
  const valid = await ruleFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  splitLoading.value = true
  try {
    file.chunks = await splitContent({
      knowledgeId: modelData.value.knowledgeId,
      url: file.url,
      ...getRule()
    })
  } catch (error) {
    console.error('获取分段内容失败:', file, error)
  } finally {
    splitLoading.value = false
  }
}

/** 处理预览分段 */
async function handleAutoSegment() {
  if (!currentFile.value && modelData.value.list && modelData.value.list.length > 0) {
    currentFile.value = modelData.value.list[0]
  }
  if (!currentFile.value) {
    message.warning('请先选择文件')
    return
  }
  await loadSplitPreview(currentFile.value)
}

/** 上一步按钮处理 */
function handlePrevStep() {
  const parentEl = parent || getCurrentInstance()?.parent
  if (parentEl && typeof parentEl.exposed?.goToPrevStep === 'function') {
    parentEl.exposed.goToPrevStep()
  }
}

/** 下一步 */
function goNext() {
  const parentEl = parent || getCurrentInstance()?.parent
  if (parentEl && typeof parentEl.exposed?.goToNextStep === 'function') {
    parentEl.exposed.goToNextStep()
  }
}

/**
 * 提交给后端的导入文件列表
 *
 * 不直接传 modelData.list：列表项还挂着前端预览用的 chunks（分段全文），只取后端字段
 */
function getImportList() {
  return modelData.value.list.map(({ name, url, source, fileSize }: any) => ({
    name,
    url,
    source,
    fileSize
  }))
}

/** 导入预览：结果与 modelData.list 顺序一一对应，提交时作为预期带回 */
async function loadPreview() {
  const preview = await previewKnowledgeDocumentImport({
    knowledgeId: modelData.value.knowledgeId,
    list: getImportList()
  })
  previewList.value = preview || []
}

/**
 * 提交新增：带上本次预览展示的去重设置、每个文件的处理结果与命中的旧文档，后端在提交时复查并核对
 *
 * 与预览不一致的文件（changed）不会导入：其余文件的结果先记下，只对变化的文件重新预览，由用户再次确认
 */
async function doCreate() {
  submitLoading.value = true
  try {
    const resp = await createKnowledgeDocumentList({
      knowledgeId: modelData.value.knowledgeId,
      ...getRule(),
      expectedDedupStrategy: previewList.value[0]?.dedupStrategy,
      expectedDedupAction: previewList.value[0]?.dedupAction,
      list: getImportList().map((item: any, index: number) => ({
        ...item,
        expectedResult: previewList.value[index]?.result,
        expectedMatchedDocumentId: previewList.value[index]?.matchedDocumentId
      }))
    })
    // 1. 记下已有定论的文件：已导入的不会再次提交
    const items = resp?.items || []
    modelData.value.documentIds = [...(modelData.value.documentIds || []), ...(resp?.ids || [])]
    modelData.value.importItems = [
      ...(modelData.value.importItems || []),
      ...items.filter((item) => !item.changed)
    ]
    // 2. 没有变化：进入下一步
    if (!items.some((item) => item.changed)) {
      previewVisible.value = false
      previewChanged.value = false
      goNext()
      return
    }
    // 3. 有变化：待导入列表只保留变化的文件，重新预览后回到导入预览弹窗确认
    modelData.value.list = modelData.value.list.filter(
      (_: any, index: number) => items[index]?.changed
    )
    if (!modelData.value.list.includes(currentFile.value)) {
      currentFile.value = modelData.value.list[0]
    }
    await loadPreview()
    previewChanged.value = true
    previewVisible.value = true
  } catch (error: any) {
    console.error('保存失败:', modelData.value, error)
  } finally {
    submitLoading.value = false
  }
}

/** 放弃结果有变化的文件：不再导入它们，查看其余文件的处理结果 */
function skipChanged() {
  modelData.value.importItems = [
    ...(modelData.value.importItems || []),
    ...modelData.value.list.map((file: any) => ({
      name: file.name,
      result: KnowledgeImportResultEnum.CONFLICT,
      message: '判重结果已变化，未重新确认，未导入'
    }))
  ]
  previewVisible.value = false
  previewChanged.value = false
  goNext()
}

/** 移除被拒绝的重复文件（预览结果与提交列表顺序一一对应） */
function removeRejected() {
  const rejectedIndexes = new Set<number>()
  previewList.value.forEach((item, index) => {
    if (item.result === KnowledgeImportResultEnum.REJECT) {
      rejectedIndexes.add(index)
    }
  })
  emit('update:modelValue', {
    ...props.modelValue,
    list: props.modelValue.list.filter((_: any, index: number) => !rejectedIndexes.has(index))
  })
  previewList.value = previewList.value.filter((_, index) => !rejectedIndexes.has(index))
  if (!modelData.value.list.length) {
    previewVisible.value = false
    message.warning('没有可导入的文件，请返回上一步重新添加')
    return
  }
  if (!previewList.value.some((item) => item.result !== KnowledgeImportResultEnum.IMPORT)) {
    previewVisible.value = false
  }
}

/** 保存操作 */
async function handleSave() {
  const valid = await ruleFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  submitLoading.value = true
  try {
    if (modelData.value.id) {
      // 修改场景：保存规则后重新分段（update 不会自动重切）
      await updateKnowledgeDocument({
        id: modelData.value.id,
        ...getRule()
      })
      await rechunkKnowledgeDocument(modelData.value.id)
      modelData.value.documentIds = [modelData.value.id]
      goNext()
      return
    }
    // 新增场景：先按去重配置做导入预览
    await loadPreview()
    previewChanged.value = false
    if (previewList.value.some((item) => item.result !== KnowledgeImportResultEnum.IMPORT)) {
      previewVisible.value = true
      return
    }
    submitLoading.value = false
    await doCreate()
  } catch (error: any) {
    console.error('保存失败:', modelData.value, error)
  } finally {
    submitLoading.value = false
  }
}

/** 初始化 */
onMounted(async () => {
  if (!currentFile.value && modelData.value.list && modelData.value.list.length > 0) {
    currentFile.value = modelData.value.list[0]
  }
  if (currentFile.value) {
    await loadSplitPreview(currentFile.value)
  }
})
</script>

<template>
  <div>
    <!-- 上部：分段规则 -->
    <div class="mb-20px">
      <div class="mb-12px flex items-center justify-between">
        <div class="flex items-center text-16px font-bold">
          分段规则
          <el-tooltip
            content="规则随本次导入的文档逐个保存，之后可在文档列表里单独修改。"
            placement="top"
          >
            <Icon icon="ep:warning" class="ml-5px text-gray-400" />
          </el-tooltip>
        </div>
        <el-button type="primary" plain size="small" @click="handleAutoSegment">预览分段</el-button>
      </div>

      <el-form ref="ruleFormRef" :model="modelData" :rules="ruleRules" label-width="110px">
        <el-form-item label="分段方式" prop="chunkStrategy">
          <el-radio-group v-model="modelData.chunkStrategy">
            <el-radio-button
              v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_CHUNK_STRATEGY)"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item
          v-if="modelData.chunkStrategy === KnowledgeChunkStrategyEnum.DELIMITER"
          label="分隔符"
          prop="delimiter"
        >
          <template #label>
            <Tooltip message="填写一个字面分隔符，超长段继续按 Token 上限切分" title="分隔符" />
          </template>
          <el-input v-model="modelData.delimiter" maxlength="255" placeholder="请输入分隔符" />
          <div class="mt-4px">
            <el-button
              v-for="item in KnowledgeDelimiterPresets"
              :key="item.label"
              size="small"
              @click="modelData.delimiter = item.value"
            >
              {{ item.label }}
            </el-button>
          </div>
        </el-form-item>
        <el-form-item
          v-if="modelData.chunkStrategy === KnowledgeChunkStrategyEnum.REGEX"
          label="正则表达式"
          prop="chunkRegex"
        >
          <template #label>
            <Tooltip message="RE2 语法，匹配处作为新段开头并保留匹配文字" title="正则表达式" />
          </template>
          <el-input
            v-model="modelData.chunkRegex"
            maxlength="200"
            show-word-limit
            placeholder="请输入正则表达式"
          />
          <div class="mt-4px">
            <el-button
              v-for="item in KnowledgeRegexPresets"
              :key="item.label"
              size="small"
              @click="modelData.chunkRegex = item.value"
            >
              {{ item.label }}
            </el-button>
          </div>
        </el-form-item>
        <el-form-item
          v-if="modelData.chunkStrategy === KnowledgeChunkStrategyEnum.SMART"
          label="分段模型"
          prop="chunkModelId"
        >
          <template #label>
            <Tooltip
              message="模型只返回分段边界，正文从原文截取；失败时文档标为失败，可改用自动分段重试。"
              title="分段模型"
            />
          </template>
          <ModelSelect
            v-model="modelData.chunkModelId"
            :type="AiModelTypeEnum.CHAT"
            placeholder="请选择对话模型"
            class="!w-full"
          />
          <div v-if="smartEstimatedCalls !== undefined" class="w-full text-12px text-orange-500">
            预计调用模型
            {{ smartEstimatedCalls }}
            次（当前文件）。调用按所选模型计费，点击“预览分段”或重新分段会再次调用。
          </div>
        </el-form-item>
        <el-form-item label="Token 上限" prop="chunkMaxTokens">
          <el-input-number v-model="modelData.chunkMaxTokens" :min="1" :max="100000" />
        </el-form-item>
        <el-form-item label="分段重叠" prop="chunkOverlapTokens">
          <template #label>
            <Tooltip message="留空按切分器默认值" title="分段重叠" />
          </template>
          <el-input-number
            v-model="modelData.chunkOverlapTokens"
            :min="0"
            :max="Math.max(0, (modelData.chunkMaxTokens || 1) - 1)"
            placeholder="默认"
          />
        </el-form-item>
      </el-form>

      <!-- 解析设置（只读） -->
      <div v-if="knowledge" class="rounded bg-gray-50 px-12px py-8px text-13px text-gray-600">
        解析设置（只读，来自知识库）：{{ parseSummary }}
        <el-tooltip :content="parseEngineTip" placement="top">
          <Icon icon="ep:question-filled" class="relative top-1px ml-2px" />
        </el-tooltip>
      </div>
    </div>

    <!-- 下部：逐文件预览 -->
    <div class="mb-10px">
      <div class="mb-10px text-16px font-bold">分段预览</div>

      <!-- 文件选择器 -->
      <div class="mb-10px">
        <el-dropdown v-if="modelData.list && modelData.list.length > 0" trigger="click">
          <div class="flex cursor-pointer items-center">
            <Icon icon="ep:document" class="mr-5px text-danger" />
            <span>{{ currentFile?.name || '请选择文件' }}</span>
            <span v-if="currentFile?.chunks" class="ml-5px text-12px text-gray-500">
              ({{ currentFile.chunks.length }}个分段)
            </span>
            <Icon icon="ep:arrow-down" class="ml-5px" />
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="(file, index) in modelData.list"
                :key="index"
                @click="selectFile(Number(index))"
              >
                {{ file.name }}
                <span v-if="file.chunks" class="ml-5px text-12px text-gray-500">
                  ({{ file.chunks.length }}个分段)
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <div v-else class="text-gray-400">暂无文件</div>
      </div>

      <!-- 文件内容预览 -->
      <div class="max-h-500px overflow-y-auto rounded-md bg-gray-50 p-15px">
        <div v-if="splitLoading" class="flex items-center justify-center py-20px">
          <Icon icon="ep:loading" class="is-loading" />
          <span class="ml-10px">正在加载分段内容...</span>
        </div>
        <template v-else-if="currentFile && currentFile.chunks && currentFile.chunks.length > 0">
          <div v-for="(chunk, index) in currentFile.chunks" :key="index" class="mb-10px">
            <div class="mb-5px text-12px text-gray-500">
              分段-{{ Number(index) + 1 }} · {{ chunk.contentLength || 0 }} 字符数 ·
              {{ chunk.tokens || 0 }} Token
            </div>
            <div class="whitespace-pre-wrap rounded-md bg-white p-10px">{{ chunk.content }}</div>
          </div>
        </template>
        <el-empty v-else description="暂无预览内容" />
      </div>
    </div>

    <!-- 底部按钮 -->
    <div class="mt-20px flex justify-between">
      <div>
        <el-button v-if="!modelData.id" @click="handlePrevStep">上一步</el-button>
      </div>
      <div>
        <el-button type="primary" :loading="submitLoading" @click="handleSave"
          >保存并处理</el-button
        >
      </div>
    </div>
  </div>

  <!-- 导入预览：重复文件处理 -->
  <Dialog title="导入预览 · 重复文件" v-model="previewVisible" width="760px">
    <el-alert
      v-if="previewChanged"
      class="!mb-12px"
      type="warning"
      :closable="false"
      show-icon
      title="提交时发现以下文件的判重结果或知识库的去重设置已变化，这些文件尚未导入。请按最新结果重新确认。"
      :description="
        modelData.documentIds?.length
          ? `其余文件已按原结果处理，其中 ${modelData.documentIds.length} 个已导入，不会重复提交。`
          : undefined
      "
    />
    <div class="mb-12px text-13px text-[var(--el-text-color-regular)]">
      当前去重设置：{{ dedupSummary }}。每个文件的处理由知识库的冲突动作决定，如需调整请到“知识库 ›
      基本信息 › 文档上传／排重”修改。
    </div>
    <div class="mb-12px">
      <el-tag
        v-for="(count, key) in previewCounts"
        :key="key"
        :type="KnowledgeImportResultOptions[Number(key)]?.type as any"
        class="mr-8px"
      >
        {{ KnowledgeImportResultOptions[Number(key)]?.label }} {{ count }}
      </el-tag>
    </div>
    <el-table :data="previewList">
      <el-table-column label="文件" prop="name" min-width="200" />
      <el-table-column label="处理结果" width="130">
        <template #default="scope">
          <el-tag :type="KnowledgeImportResultOptions[scope.row.result]?.type as any">
            {{ KnowledgeImportResultOptions[scope.row.result]?.label }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="说明" min-width="260">
        <template #default="scope">
          <span v-if="scope.row.matchedDocumentName"
            >旧文档：{{ scope.row.matchedDocumentName }}；</span
          >
          {{ scope.row.message }}
        </template>
      </el-table-column>
    </el-table>
    <div v-if="hasReject" class="mt-8px text-12px text-[var(--el-color-danger)]">
      冲突动作为“拒绝”：移除重复文件后才能提交。
    </div>
    <template #footer>
      <el-button v-if="hasReject" type="primary" @click="removeRejected">移除重复项</el-button>
      <el-button v-else type="primary" :loading="submitLoading" @click="doCreate"
        >确认提交</el-button
      >
      <el-button v-if="previewChanged && modelData.importItems?.length" @click="skipChanged">
        不导入这些文件，查看已处理结果
      </el-button>
      <el-button @click="previewVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
